import { DocumentaryEpisode } from '../data/documentaryData';

export interface RenderFrameOptions {
  episode: DocumentaryEpisode;
  image: HTMLImageElement | null;
  /** Progress within current episode: 0.0 to 1.0 */
  episodeProgress: number;
  /** Continuous clock in seconds for micro-motion & atmospheric particles */
  clockSec: number;
  /** Voice amplitude 0.0 to 1.0 from real TTS audio */
  voiceEnergy: number;
  /** Whether subtitles should be drawn onto the canvas */
  showSubtitles: boolean;
  /** Whether user prefers reduced motion */
  reducedMotion?: boolean;
}

interface CameraKeyframe {
  scale: number;
  offsetX: number;
  offsetY: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Multi-shot documentary B-roll camera choreography per episode:
 * Smooth push-ins, horizontal environmental pans, and detail reveals.
 */
function getBrollCamera(episodeId: number, progress: number): CameraKeyframe {
  const p = Math.max(0, Math.min(1, progress));

  if (episodeId === 1) {
    // Living room: sunlit curtains on left -> study desk & plants -> bookshelf pull-back
    if (p < 0.38) {
      const t = easeInOut(p / 0.38);
      return { scale: lerp(1.04, 1.16, t), offsetX: lerp(-0.04, -0.02, t), offsetY: lerp(0, 0.02, t) };
    }
    if (p < 0.72) {
      const t = easeInOut((p - 0.38) / 0.34);
      return { scale: lerp(1.16, 1.2, t), offsetX: lerp(-0.02, 0.05, t), offsetY: lerp(0.02, -0.01, t) };
    }
    const t = easeInOut((p - 0.72) / 0.28);
    return { scale: lerp(1.12, 1.02, t), offsetX: lerp(0.03, 0, t), offsetY: 0 };
  }

  if (episodeId === 2) {
    // Heating & Appliances: close on radiator left -> pan across to fridge, washer & kettle right
    if (p < 0.36) {
      const t = easeInOut(p / 0.36);
      return { scale: lerp(1.14, 1.22, t), offsetX: lerp(-0.06, -0.05, t), offsetY: lerp(0.03, 0.05, t) };
    }
    if (p < 0.72) {
      const t = easeInOut((p - 0.36) / 0.36);
      return { scale: lerp(1.2, 1.18, t), offsetX: lerp(-0.04, 0.07, t), offsetY: lerp(0.03, 0.01, t) };
    }
    const t = easeInOut((p - 0.72) / 0.28);
    return { scale: lerp(1.12, 1.03, t), offsetX: lerp(0.04, 0, t), offsetY: 0 };
  }

  if (episodeId === 3) {
    // Waste habits: phone charger right -> steaming uncovered pot -> open glowing fridge center -> wide
    if (p < 0.34) {
      const t = easeInOut(p / 0.34);
      return { scale: lerp(1.18, 1.26, t), offsetX: lerp(0.07, 0.08, t), offsetY: lerp(0.02, 0.04, t) };
    }
    if (p < 0.68) {
      const t = easeInOut((p - 0.34) / 0.34);
      return { scale: lerp(1.24, 1.2, t), offsetX: lerp(0.06, -0.02, t), offsetY: lerp(0.02, 0, t) };
    }
    const t = easeInOut((p - 0.68) / 0.32);
    return { scale: lerp(1.14, 1.03, t), offsetX: lerp(-0.02, 0, t), offsetY: 0 };
  }

  if (episodeId === 4) {
    // Efficiency: warm LED bulb -> 19°C thermostat -> calm shelf & sunlit window
    if (p < 0.38) {
      const t = easeInOut(p / 0.38);
      return { scale: lerp(1.12, 1.22, t), offsetX: lerp(-0.05, -0.02, t), offsetY: lerp(-0.02, 0, t) };
    }
    if (p < 0.72) {
      const t = easeInOut((p - 0.38) / 0.34);
      return { scale: lerp(1.22, 1.18, t), offsetX: lerp(-0.02, 0.04, t), offsetY: 0 };
    }
    const t = easeInOut((p - 0.72) / 0.28);
    return { scale: lerp(1.12, 1.03, t), offsetX: lerp(0.03, 0, t), offsetY: 0 };
  }

  // Episode 5: Ashtarak town & green hills golden-hour panorama reveal
  if (p < 0.4) {
    const t = easeInOut(p / 0.4);
    return { scale: lerp(1.14, 1.22, t), offsetX: lerp(-0.04, 0.04, t), offsetY: lerp(0, -0.02, t) };
  }
  if (p < 0.75) {
    const t = easeInOut((p - 0.4) / 0.35);
    return { scale: lerp(1.2, 1.1, t), offsetX: lerp(0.04, 0.01, t), offsetY: lerp(-0.02, 0, t) };
  }
  const t = easeInOut((p - 0.75) / 0.25);
  return { scale: lerp(1.1, 1.02, t), offsetX: lerp(0.01, 0, t), offsetY: 0 };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAtmosphericBrollEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  episode: DocumentaryEpisode,
  progress: number,
  clockSec: number,
  voiceEnergy: number,
  reducedMotion?: boolean
) {
  // Subtle shot cross-dissolve at cut points
  const boundary1 = Math.abs(progress - 0.36);
  const boundary2 = Math.abs(progress - 0.72);
  const minDist = Math.min(boundary1, boundary2);
  if (minDist < 0.025) {
    const fade = (1 - minDist / 0.025) * 0.25;
    ctx.fillStyle = `rgba(15, 23, 42, ${fade.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  // Sunlit dust motes / ambient warm glow
  if (!reducedMotion) {
    const moteCount = 16;
    for (let i = 0; i < moteCount; i++) {
      const seed = i * 1.73;
      const mx = ((Math.sin(clockSec * 0.2 + seed) * 0.5 + 0.5) * 0.9 + 0.05) * w;
      const my = ((Math.cos(clockSec * 0.16 + seed * 1.3) * 0.5 + 0.5) * 0.75 + 0.08) * h;
      const radius = 1.4 + (i % 3) * 0.75;
      const alpha = 0.06 + (Math.sin(clockSec * 1.1 + seed) * 0.5 + 0.5) * 0.09;
      ctx.fillStyle = `rgba(255, 250, 235, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle warm light shimmer on Episode 4 (LED bulb) & Episode 1/5 (window sunlight)
    if (episode.id === 4 || episode.id === 1 || episode.id === 5) {
      const glowPulse = 0.06 + Math.sin(clockSec * 1.4) * 0.025;
      const gx = episode.id === 4 ? w * 0.36 : w * 0.28;
      const gy = episode.id === 4 ? h * 0.44 : h * 0.32;
      const glow = ctx.createRadialGradient(gx, gy, 20, gx, gy, w * 0.38);
      glow.addColorStop(0, `rgba(254, 243, 199, ${glowPulse.toFixed(3)})`);
      glow.addColorStop(1, 'rgba(254, 243, 199, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // Animated Documentary Graphic Data Card
  if (progress > 0.1 && progress < 0.94) {
    const enterAlpha = Math.min(1, (progress - 0.1) / 0.08);
    const exitAlpha = Math.min(1, (0.94 - progress) / 0.08);
    const cardAlpha = Math.min(enterAlpha, exitAlpha);

    const cardW = 340;
    const cardH = 112;
    const cardX = w - cardW - 36;
    const cardY = 82 + (1 - enterAlpha) * 14;

    ctx.save();
    ctx.globalAlpha = cardAlpha;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = episode.id === 3 ? '#F59E0B' : '#10B981';
    ctx.fillRect(cardX + 18, cardY + 20, 36, 3);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 13px "Plus Jakarta Sans", "Noto Sans Armenian", sans-serif';
    ctx.fillText(`Դրվագ ${episode.code} · ${episode.shortTitle}`, cardX + 18, cardY + 42);

    ctx.fillStyle = episode.id === 3 ? '#FCD34D' : '#6EE7B7';
    ctx.font = '700 28px "IBM Plex Mono", "Noto Sans Armenian", monospace';
    ctx.fillText(episode.keyMetricValue, cardX + 18, cardY + 76);

    const barW = cardW - 36;
    const barY = cardY + 90;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    drawRoundedRect(ctx, cardX + 18, barY, barW, 6, 3);
    ctx.fill();

    const fillRatio =
      episode.id === 2
        ? 0.65
        : episode.id === 3
        ? 0.2
        : episode.id === 4
        ? 0.1
        : Math.min(1, progress * 1.1);
    const pulseWidth = barW * Math.min(1, fillRatio * Math.min(1, (progress - 0.1) * 3.5));

    ctx.fillStyle = episode.id === 3 ? '#F59E0B' : '#10B981';
    drawRoundedRect(ctx, cardX + 18, barY, Math.max(8, pulseWidth), 6, 3);
    ctx.fill();

    ctx.restore();
  }

  // Real-time audio cadence equalizer bars
  if (voiceEnergy > 0.03) {
    const eqX = 36;
    const eqY = 66;
    for (let b = 0; b < 5; b++) {
      const wave = Math.abs(Math.sin(clockSec * 9 + b * 1.1));
      const barH = 4 + (voiceEnergy * 16 + wave * 6);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.92)';
      drawRoundedRect(ctx, eqX + b * 7, eqY - barH / 2, 4, barH, 2);
      ctx.fill();
    }
  }
}

export function renderDocumentaryFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: RenderFrameOptions
) {
  const {
    episode,
    image,
    episodeProgress,
    clockSec,
    voiceEnergy,
    showSubtitles,
    reducedMotion,
  } = options;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, height);

  if (image && image.complete && image.naturalWidth > 0) {
    const cam = reducedMotion
      ? { scale: 1.02, offsetX: 0, offsetY: 0 }
      : getBrollCamera(episode.id, episodeProgress);

    const swayX = reducedMotion ? 0 : Math.sin(clockSec * 0.65) * 0.003;
    const swayY = reducedMotion ? 0 : Math.cos(clockSec * 0.8) * 0.002;

    const imgAspect = image.naturalWidth / image.naturalHeight;
    const canvasAspect = width / height;

    let baseW = width;
    let baseH = height;
    if (imgAspect > canvasAspect) {
      baseH = height;
      baseW = height * imgAspect;
    } else {
      baseW = width;
      baseH = width / imgAspect;
    }

    const drawW = baseW * cam.scale;
    const drawH = baseH * cam.scale;
    const drawX = (width - drawW) / 2 - (cam.offsetX + swayX) * width;
    const drawY = (height - drawH) / 2 - (cam.offsetY + swayY) * height;

    ctx.drawImage(image, drawX, drawY, drawW, drawH);
  }

  // Subtle filmic vignette
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.3,
    width / 2,
    height / 2,
    width * 0.75
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 6, 23, 0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Top gradient scrim
  const topScrim = ctx.createLinearGradient(0, 0, 0, 120);
  topScrim.addColorStop(0, 'rgba(2, 6, 23, 0.78)');
  topScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, width, 120);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px "Plus Jakarta Sans", "Noto Sans Armenian", sans-serif';
  ctx.fillText(`Դրվագ ${episode.code} · ${episode.title}`, 36, 40);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.font = '500 15px "IBM Plex Mono", monospace';
  const timeText = episode.timeRange;
  const timeWidth = ctx.measureText(timeText).width;
  ctx.fillText(timeText, width - timeWidth - 36, 40);

  drawAtmosphericBrollEffects(
    ctx,
    width,
    height,
    episode,
    episodeProgress,
    clockSec,
    voiceEnergy,
    reducedMotion
  );

  // Bottom Subtitle Scrim + Word-Highlighted Armenian Voiceover Subtitles
  if (showSubtitles) {
    const bottomScrim = ctx.createLinearGradient(0, height - 210, 0, height);
    bottomScrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
    bottomScrim.addColorStop(0.45, 'rgba(2, 6, 23, 0.76)');
    bottomScrim.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
    ctx.fillStyle = bottomScrim;
    ctx.fillRect(0, height - 210, width, 210);

    ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Armenian", sans-serif';
    const maxTextW = Math.min(980, width - 120);
    const lines = wrapLines(ctx, `«${episode.voiceover}»`, maxTextW);
    const lineHeight = 31;
    const startY = height - 34 - (lines.length - 1) * lineHeight;

    const allWords = `«${episode.voiceover}»`.split(/\s+/);
    const spokenWordCount = Math.floor(episodeProgress * (allWords.length + 1));

    let wordCursor = 0;
    ctx.font = '600 22px "Plus Jakarta Sans", "Noto Sans Armenian", sans-serif';

    for (let li = 0; li < lines.length; li++) {
      const lineWords = lines[li].split(/\s+/);
      let cursorX = 64;
      const yPos = startY + li * lineHeight;

      for (let wi = 0; wi < lineWords.length; wi++) {
        const token = lineWords[wi] + (wi < lineWords.length - 1 ? ' ' : '');
        const isSpoken = wordCursor <= spokenWordCount;
        ctx.fillStyle = isSpoken ? '#FFFFFF' : 'rgba(226, 232, 240, 0.55)';
        ctx.fillText(token, cursorX, yPos);
        cursorX += ctx.measureText(token).width;
        wordCursor++;
      }
    }
  }
}
