import { DocumentaryEpisode } from '../data/documentaryData';
import { renderDocumentaryFrame } from './documentaryVideoRenderer';
import { ArticulationState, computeSpeechArticulation } from './speechArticulation';

export interface ExportVideoOptions {
  episodes: DocumentaryEpisode[];
  getAudioBlobUrl: (episode: DocumentaryEpisode) => Promise<string>;
  showSubtitles: boolean;
  onProgress: (statusText: string, percent: number) => void;
  signal?: AbortSignal;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

export async function exportDocumentaryAsWebm({
  episodes,
  getAudioBlobUrl,
  showSubtitles,
  onProgress,
  signal,
}: ExportVideoOptions): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Ձեր դիտարկիչը չի աջակցում տեսանյութի արտահանմանը։');
  }

  const mimeType = pickSupportedMimeType();
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Չհաջողվեց ստեղծել տեսանկարահանման կտավը։');
  }

  const audioCtx = new AudioContext();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const dest = audioCtx.createMediaStreamDestination();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 128;
  analyser.connect(dest);

  const decodedEpisodes: Array<{
    episode: DocumentaryEpisode;
    image: HTMLImageElement | null;
    audioBuffer: AudioBuffer;
  }> = [];

  for (let i = 0; i < episodes.length; i++) {
    if (signal?.aborted) {
      await audioCtx.close();
      throw new Error('Արտահանումը չեղարկվեց։');
    }
    const ep = episodes[i];
    onProgress(`Հայերեն ձայնի և կադրերի պատրաստում (${i + 1}/${episodes.length})`, Math.round(((i + 0.5) / episodes.length) * 35));
    const [blobUrl, img] = await Promise.all([getAudioBlobUrl(ep), loadImage(ep.imageUrl)]);
    const resp = await fetch(blobUrl);
    const arrayBuffer = await resp.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    decodedEpisodes.push({ episode: ep, image: img, audioBuffer });
  }

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, mimeType ? { mimeType } : undefined);
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const out = new Blob(chunks, { type: mimeType || 'video/webm' });
      resolve(out);
    };
    recorder.onerror = () => {
      reject(new Error('Տեսանյութի ձայնագրման սխալ։'));
    };
  });

  recorder.start(250);

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  let totalDuration = 0;
  for (const item of decodedEpisodes) {
    totalDuration += item.audioBuffer.duration;
  }

  let elapsedTotal = 0;
  let articulation: ArticulationState = { energy: 0, mouthOpen: 0, mouthWide: 0 };

  try {
    for (let i = 0; i < decodedEpisodes.length; i++) {
      if (signal?.aborted) {
        recorder.stop();
        throw new Error('Արտահանումը չեղարկվեց։');
      }

      const { episode, image, audioBuffer } = decodedEpisodes[i];
      const epDur = Math.max(1, audioBuffer.duration);

      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(analyser);

      let ended = false;
      source.onended = () => {
        ended = true;
      };

      const epStartPerf = performance.now();
      source.start();

      await new Promise<void>((resolve) => {
        const tick = () => {
          if (signal?.aborted) {
            try {
              source.stop();
            } catch {
              // ignore
            }
            resolve();
            return;
          }

          const elapsedEp = (performance.now() - epStartPerf) / 1000;
          const epProgress = Math.min(1, elapsedEp / epDur);

          analyser.getByteFrequencyData(freqData);
          const clock = elapsedTotal + elapsedEp;
          articulation = computeSpeechArticulation(freqData, clock, articulation, !ended);

          renderDocumentaryFrame(ctx, canvas.width, canvas.height, {
            episode,
            image,
            episodeProgress: epProgress,
            clockSec: clock,
            voiceEnergy: articulation.energy,
            showSubtitles,
          });

          const overallPct = 35 + Math.round(((elapsedTotal + elapsedEp) / totalDuration) * 55);
          onProgress(
            `Տեսանյութի նկարահանում · Դրվագ ${episode.code}/${episodes.length}`,
            Math.min(90, overallPct)
          );

          if (ended || elapsedEp >= epDur) {
            resolve();
            return;
          }
          window.setTimeout(tick, 33);
        };
        tick();
      });

      elapsedTotal += epDur;
    }
  } finally {
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    await audioCtx.close();
  }

  const webmBlob = await recordingFinished;
  if (signal?.aborted) {
    throw new Error('Արտահանումը չեղարկվեց։');
  }

  onProgress('MP4 ձևաչափի փոխակերպում...', 94);
  const resp = await fetch('/api/convert-mp4', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: webmBlob,
    signal,
  });

  if (!resp.ok) {
    let errMessage = 'Չհաջողվեց ստանալ MP4 տեսանյութը։';
    try {
      const errJson = (await resp.json()) as { error?: string };
      if (errJson.error) errMessage = errJson.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(errMessage);
  }

  const mp4Blob = await resp.blob();
  onProgress('MP4 տեսանյութը պատրաստ է', 100);
  return mp4Blob;
}
