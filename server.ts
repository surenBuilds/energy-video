import "dotenv/config";
import express from "express";
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { GoogleGenAI } from "@google/genai";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const CACHE_DIR = path.join("/tmp", "ashtarak-tts-cache");

if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

const memoryAudioCache = new Map<string, string>();

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);

function getCacheKey(episodeId: number, voiceName: string, text: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${episodeId}:${voiceName}:${text}`)
    .digest("hex")
    .slice(0, 16);
  return `ep_${episodeId}_${voiceName}_${hash}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post(
    "/api/convert-mp4",
    express.raw({
      type: ["application/octet-stream", "video/webm"],
      limit: "250mb",
    }),
    async (req, res) => {
      const id = crypto.randomBytes(8).toString("hex");
      const inPath = path.join("/tmp", `ashtarak_in_${id}.webm`);
      const outPath = path.join("/tmp", `ashtarak_out_${id}.mp4`);

      try {
        const bodyBuf = req.body;
        if (!Buffer.isBuffer(bodyBuf) || bodyBuf.length < 100) {
          res.status(400).json({ error: "Անվավեր տեսանյութի տվյալներ MP4 փոխակերպման համար։" });
          return;
        }

        fs.writeFileSync(inPath, bodyBuf);

        await execFileAsync(
          "ffmpeg",
          [
            "-y",
            "-i",
            inPath,
            "-vsync",
            "cfr",
            "-r",
            "30",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "22",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
            outPath,
          ],
          { timeout: 180000, maxBuffer: 10 * 1024 * 1024 }
        );

        const mp4Buffer = fs.readFileSync(outPath);
        res.setHeader("Content-Type", "video/mp4");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="ashtarak-energy-documentary.mp4"'
        );
        res.send(mp4Buffer);
      } catch (err: unknown) {
        console.error("MP4 conversion error:", err);
        const msg =
          err instanceof Error
            ? err.message
            : "Չհաջողվեց փոխակերպել տեսանյութը MP4 ձևաչափի։";
        res.status(500).json({ error: msg });
      } finally {
        try {
          if (fs.existsSync(inPath)) fs.unlinkSync(inPath);
        } catch {
          // ignore
        }
        try {
          if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
        } catch {
          // ignore
        }
      }
    }
  );

  app.post("/api/tts", async (req, res) => {
    try {
      const body = req.body as {
        episodeId?: number;
        text?: string;
        voiceName?: string;
      };

      const episodeId = Number(body?.episodeId || 1);
      const text = typeof body?.text === "string" ? body.text.trim() : "";
      const requestedVoice =
        typeof body?.voiceName === "string" && ALLOWED_VOICES.has(body.voiceName)
          ? body.voiceName
          : "Puck";

      if (!text || text.length > 2000) {
        res.status(400).json({ error: "Անվավեր տեքստ ձայնագրման համար։" });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: "GEMINI_API_KEY կարգավորված չէ սերվերի միջավայրում։",
        });
        return;
      }

      const cacheKey = getCacheKey(episodeId, requestedVoice, text);
      const cachedMemory = memoryAudioCache.get(cacheKey);
      if (cachedMemory) {
        res.json({ audioBase64: cachedMemory, mimeType: "audio/wav", cached: true });
        return;
      }

      const cacheFilePath = path.join(CACHE_DIR, `${cacheKey}.wav`);
      if (fs.existsSync(cacheFilePath)) {
        const fileBase64 = fs.readFileSync(cacheFilePath).toString("base64");
        memoryAudioCache.set(cacheKey, fileBase64);
        res.json({ audioBase64: fileBase64, mimeType: "audio/wav", cached: true });
        return;
      }

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style:
                    "Warm, calm, credible young Armenian documentary presenter speaking clear natural Armenian with steady documentary pacing",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: requestedVoice },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      let base64Audio: string | undefined;
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          break;
        }
      }

      if (!base64Audio) {
        res.status(502).json({
          error: "Ձայնային հոսքը չհաջողվեց ստանալ մոդելից։ Փորձեք կրկին։",
        });
        return;
      }

      memoryAudioCache.set(cacheKey, base64Audio);
      fs.writeFileSync(cacheFilePath, Buffer.from(base64Audio, "base64"));

      res.json({ audioBase64: base64Audio, mimeType: "audio/wav", cached: false });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Սերվերի սխալ ձայնի գեներացման ժամանակ։";
      console.error("TTS API error:", err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
