import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DOCUMENTARY_CHARACTER,
  DOCUMENTARY_EPISODES,
  DocumentaryEpisode,
} from '../data/documentaryData';
import { renderDocumentaryFrame } from '../utils/documentaryVideoRenderer';
import { exportDocumentaryAsWebm } from '../utils/exportDocumentaryVideo';
import { ArticulationState, computeSpeechArticulation } from '../utils/speechArticulation';

interface DocumentaryPlayerProps {
  currentTime: number;
  setCurrentTime: React.Dispatch<React.SetStateAction<number>>;
  isPlaying: boolean;
  setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
  activeEpisode: DocumentaryEpisode;
  onSelectEpisode: (episode: DocumentaryEpisode) => void;
}

type VoiceChoice = 'Puck' | 'Charon' | 'Kore';

const VOICE_OPTIONS: Array<{ id: VoiceChoice; label: string }> = [
  { id: 'Puck', label: 'Արամ (Երիտասարդ)' },
  { id: 'Charon', label: 'Դավիթ (Վավերագրական)' },
  { id: 'Kore', label: 'Անի (Պարզ)' },
];

function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.min(DOCUMENTARY_CHARACTER.totalDurationSec, Math.floor(seconds)));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const DocumentaryPlayer: React.FC<DocumentaryPlayerProps> = ({
  currentTime,
  setCurrentTime,
  isPlaying,
  setIsPlaying,
  activeEpisode,
  onSelectEpisode,
}) => {
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25>(1);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceName, setVoiceName] = useState<VoiceChoice>('Puck');
  const [isTheaterExpanded, setIsTheaterExpanded] = useState(false);

  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);

  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [exportPercent, setExportPercent] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeConnectedRef = useRef(false);

  const loadedImagesRef = useRef<Record<number, HTMLImageElement>>({});
  const audioCacheRef = useRef<Record<string, string>>({});
  const pendingAudioRequestsRef = useRef<Record<string, Promise<string>>>({});
  const exportAbortRef = useRef<AbortController | null>(null);
  const activeEpisodeRef = useRef(activeEpisode);
  activeEpisodeRef.current = activeEpisode;

  // Preload all 5 documentary scene frames into HTMLImageElement cache
  useEffect(() => {
    for (const ep of DOCUMENTARY_EPISODES) {
      if (!loadedImagesRef.current[ep.id]) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = ep.imageUrl;
        loadedImagesRef.current[ep.id] = img;
      }
    }
  }, []);

  // Fetch & cache WAV blob URL for an episode's Armenian narration from /api/tts
  const getEpisodeAudioUrl = useCallback(
    async (episode: DocumentaryEpisode): Promise<string> => {
      const cacheKey = `${episode.id}:${voiceName}`;
      if (audioCacheRef.current[cacheKey]) {
        return audioCacheRef.current[cacheKey];
      }

      if (awaitingRequestExists(pendingAudioRequestsRef.current, cacheKey)) {
        return pendingAudioRequestsRef.current[cacheKey];
      }

      const promise = (async () => {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            episodeId: episode.id,
            text: episode.voiceover,
            voiceName,
          }),
        });

        const payload = (await res.json()) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (!res.ok || !payload.audioBase64) {
          throw new Error(payload.error || 'Չհաջողվեց ստանալ հայերեն ձայնագրությունը։');
        }

        const binary = atob(payload.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: payload.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        audioCacheRef.current[cacheKey] = url;
        return url;
      })();

      pendingAudioRequestsRef.current[cacheKey] = promise;
      try {
        return await promise;
      } finally {
        delete pendingAudioRequestsRef.current[cacheKey];
      }
    },
    [voiceName]
  );

  // Connect Web Audio AnalyserNode to the shared <audio> element once on user interaction
  const ensureAudioAnalyser = useCallback(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      audioCtxRef.current = new AudioCtx();
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }

    if (!sourceNodeConnectedRef.current && audioCtxRef.current) {
      try {
        const source = audioCtxRef.current.createMediaElementSource(audioEl);
        const analyser = audioCtxRef.current.createAnalyser();
        analyser.fftSize = 128;
        source.connect(analyser);
        analyser.connect(audioCtxRef.current.destination);
        analyserRef.current = analyser;
        sourceNodeConnectedRef.current = true;
      } catch {
        // Fallback smoothly if already connected
      }
    }
  }, []);

  // Synchronize Armenian TTS audio playback with activeEpisode & isPlaying
  useEffect(() => {
    const audioEl = audioRef.current;
    if (!audioEl) return;

    if (!isPlaying || !voiceEnabled) {
      audioEl.pause();
      setAudioLoading(false);
      return;
    }

    let cancelled = false;
    setAudioError(null);

    const startEpisodeAudio = async () => {
      try {
        const cacheKey = `${activeEpisode.id}:${voiceName}`;
        if (!audioCacheRef.current[cacheKey]) {
          setAudioLoading(true);
        }

        const url = await getEpisodeAudioUrl(activeEpisode);
        if (cancelled) return;

        setAudioLoading(false);

        if (audioEl.src !== url) {
          audioEl.src = url;
          audioEl.load();
        }
        audioEl.playbackRate = playbackRate;
        ensureAudioAnalyser();
        await audioEl.play();

        // Pre-fetch next episode's Armenian audio in background for seamless transition
        const idx = DOCUMENTARY_EPISODES.findIndex((e) => e.id === activeEpisode.id);
        const nextEp = DOCUMENTARY_EPISODES[idx + 1];
        if (nextEp) {
          getEpisodeAudioUrl(nextEp).catch(() => {});
        }
      } catch (err: unknown) {
        if (cancelled) return;
        setAudioLoading(false);
        setAudioError(
          err instanceof Error ? err.message : 'Չհաջողվեց միացնել հայերեն ձայնը։'
        );
      }
    };

    startEpisodeAudio();

    return () => {
      cancelled = true;
    };
  }, [
    activeEpisode,
    activeEpisode.id,
    ensureAudioAnalyser,
    getEpisodeAudioUrl,
    isPlaying,
    playbackRate,
    voiceEnabled,
    voiceName,
  ]);

  // Update playback rate dynamically when toggled mid-episode
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Fallback timer when voice is muted or waiting for audio
  useEffect(() => {
    if (!isPlaying) return;
    if (voiceEnabled && !audioError) return;

    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.2 * playbackRate;
        if (next >= DOCUMENTARY_CHARACTER.totalDurationSec) {
          setIsPlaying(false);
          return DOCUMENTARY_CHARACTER.totalDurationSec;
        }
        return next;
      });
    }, 200);

    return () => window.clearInterval(interval);
  }, [audioError, isPlaying, playbackRate, setCurrentTime, setIsPlaying, voiceEnabled]);

  // 30fps Live Canvas Renderer Loop (smooth multi-shot motion + lip-sync + blinking + subtitles)
  const articulationRef = useRef<ArticulationState>({
    energy: 0,
    mouthOpen: 0,
    mouthWide: 0,
  });

  useEffect(() => {
    let rafId = 0;
    const freqBuffer = new Uint8Array(64);
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const drawLoop = (nowMs: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const ep = activeEpisodeRef.current;
          const img = loadedImagesRef.current[ep.id] || null;
          const clockSec = nowMs / 1000;

          let epProgress = 0;
          if (voiceEnabled && audioDuration && audioDuration > 0 && !audioError) {
            epProgress = Math.max(0, Math.min(1, audioCurrentTime / audioDuration));
          } else {
            epProgress = Math.max(
              0,
              Math.min(1, (currentTime - ep.startSec) / (ep.endSec - ep.startSec))
            );
          }

          const isActivelySpeaking =
            isPlaying && voiceEnabled && !audioLoading && !audioError;

          if (isActivelySpeaking && analyserRef.current) {
            analyserRef.current.getByteFrequencyData(freqBuffer);
            articulationRef.current = computeSpeechArticulation(
              freqBuffer,
              clockSec,
              articulationRef.current,
              true
            );
          } else if (isActivelySpeaking) {
            // Smooth fallback cadence if Web Audio analyser isn't attached
            const cad = 0.38 + 0.32 * Math.sin(clockSec * 19.5);
            articulationRef.current = {
              energy: 0.45,
              mouthOpen: Math.max(0, cad),
              mouthWide: Math.sin(clockSec * 9.2) * 0.16,
            };
          } else {
            articulationRef.current = computeSpeechArticulation(
              freqBuffer,
              clockSec,
              articulationRef.current,
              false
            );
          }

          renderDocumentaryFrame(ctx, canvas.width, canvas.height, {
            episode: ep,
            image: img,
            episodeProgress: epProgress,
            clockSec,
            voiceEnergy: articulationRef.current.energy,
            showSubtitles,
            reducedMotion,
          });
        }
      }
      rafId = window.requestAnimationFrame(drawLoop);
    };

    rafId = window.requestAnimationFrame(drawLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    audioCurrentTime,
    audioDuration,
    audioError,
    audioLoading,
    currentTime,
    isPlaying,
    showSubtitles,
    voiceEnabled,
  ]);

  // Handle real <audio> timeupdate & ended events to advance timeline seamlessly
  const handleAudioTimeUpdate = () => {
    const audioEl = audioRef.current;
    if (!audioEl || !audioEl.duration || Number.isNaN(audioEl.duration)) return;

    setAudioDuration(audioEl.duration);
    setAudioCurrentTime(audioEl.currentTime);

    const ratio = Math.max(0, Math.min(0.995, audioEl.currentTime / audioEl.duration));
    const mappedGlobalSec =
      activeEpisode.startSec + ratio * (activeEpisode.endSec - activeEpisode.startSec);
    setCurrentTime(mappedGlobalSec);
  };

  const handleAudioEnded = () => {
    const idx = DOCUMENTARY_EPISODES.findIndex((e) => e.id === activeEpisode.id);
    const nextEp = DOCUMENTARY_EPISODES[idx + 1];
    if (nextEp) {
      setAudioCurrentTime(0);
      setAudioDuration(null);
      setCurrentTime(nextEp.startSec);
    } else {
      setIsPlaying(false);
      setCurrentTime(DOCUMENTARY_CHARACTER.totalDurationSec);
    }
  };

  const handleTogglePlay = () => {
    ensureAudioAnalyser();
    if (currentTime >= DOCUMENTARY_CHARACTER.totalDurationSec) {
      setCurrentTime(0);
      setAudioCurrentTime(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioCurrentTime(0);
    setAudioDuration(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  };

  const handleSelectEpisodeClean = (ep: DocumentaryEpisode) => {
    setAudioCurrentTime(0);
    setAudioDuration(null);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    onSelectEpisode(ep);
  };

  const handlePrevEpisode = () => {
    const idx = DOCUMENTARY_EPISODES.findIndex((ep) => ep.id === activeEpisode.id);
    handleSelectEpisodeClean(DOCUMENTARY_EPISODES[Math.max(0, idx - 1)]);
  };

  const handleNextEpisode = () => {
    const idx = DOCUMENTARY_EPISODES.findIndex((ep) => ep.id === activeEpisode.id);
    handleSelectEpisodeClean(
      DOCUMENTARY_EPISODES[Math.min(DOCUMENTARY_EPISODES.length - 1, idx + 1)]
    );
  };

  const handleToggleTheater = async () => {
    if (stageRef.current && document.fullscreenEnabled) {
      try {
        if (!document.fullscreenElement) {
          await stageRef.current.requestFullscreen();
          setIsTheaterExpanded(true);
          return;
        } else {
          await document.exitFullscreen();
          setIsTheaterExpanded(false);
          return;
        }
      } catch {
        setIsTheaterExpanded((prev) => !prev);
        return;
      }
    }
    setIsTheaterExpanded((prev) => !prev);
  };

  const handleExportVideo = async () => {
    if (isExporting) {
      exportAbortRef.current?.abort();
      setIsExporting(false);
      return;
    }

    setIsPlaying(false);
    audioRef.current?.pause();
    setAudioError(null);
    setIsExporting(true);
    setExportPercent(0);
    setExportStatus('Նախապատրաստվում է...');

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const videoBlob = await exportDocumentaryAsWebm({
        episodes: DOCUMENTARY_EPISODES,
        getAudioBlobUrl: getEpisodeAudioUrl,
        showSubtitles,
        signal: controller.signal,
        onProgress: (text, pct) => {
          setExportStatus(text);
          setExportPercent(pct);
        },
      });

      const url = URL.createObjectURL(videoBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ashtarak-energy-documentary.mp4';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      if (!(err instanceof Error && err.message.includes('չեղարկվեց'))) {
        setAudioError(
          err instanceof Error ? err.message : 'Տեսանյութի արտահանումը չհաջողվեց։'
        );
      }
    } finally {
      setIsExporting(false);
      exportAbortRef.current = null;
    }
  };

  const episodeProgressPct =
    voiceEnabled && audioDuration && audioDuration > 0 && !audioError
      ? Math.max(0, Math.min(100, (audioCurrentTime / audioDuration) * 100))
      : Math.max(
          0,
          Math.min(
            100,
            ((currentTime - activeEpisode.startSec) /
              (activeEpisode.endSec - activeEpisode.startSec)) *
              100
          )
        );

  return (
    <section id="screening" className="scroll-mt-20">
      <audio
        ref={audioRef}
        onTimeUpdate={handleAudioTimeUpdate}
        onEnded={handleAudioEnded}
        preload="auto"
      />

      <div
        ref={stageRef}
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch ${
          isTheaterExpanded ? 'bg-slate-950 p-4 lg:p-6 rounded-xl' : ''
        }`}
      >
        {/* Left Zone: Live 30fps Moving Documentary Video Canvas (65%) */}
        <div className="lg:col-span-8 flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="relative aspect-video bg-slate-950 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              className="w-full h-full block object-cover"
              aria-label={`Վավերագրական տեսանյութ՝ Դրվագ ${activeEpisode.code}`}
            />

            {/* Loading Armenian Speech Overlay */}
            {audioLoading && (
              <div className="absolute inset-0 bg-slate-950/60 flex flex-col items-center justify-center gap-3 text-white p-4">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
                <p className="text-sm font-medium">Պատրաստվում է հայերեն ձայնագրությունը...</p>
              </div>
            )}

            {/* Video Export Progress Overlay */}
            {isExporting && (
              <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-4 text-white p-6 text-center">
                <Loader2 className="w-9 h-9 animate-spin text-emerald-400" />
                <div className="space-y-1">
                  <p className="text-base font-semibold">{exportStatus}</p>
                  <p className="text-xs font-mono-tabular text-slate-300">{exportPercent}%</p>
                </div>
                <div className="w-64 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${exportPercent}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportVideo}
                  className="px-4 py-2 rounded-lg border border-slate-600 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Չեղարկել արտահանումը
                </button>
              </div>
            )}
          </div>

          {/* Error Notice if TTS or Export fails */}
          {audioError && (
            <div className="px-4 py-2.5 bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-3 text-xs text-rose-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{audioError}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAudioError(null);
                  setIsPlaying(true);
                }}
                className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Կրկին փորձել
              </button>
            </div>
          )}

          {/* Interactive Timeline & Playback Controls */}
          <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>5 դրվագ · Հայերեն խոսքով և շարժվող կադրերով</span>
                <span className="font-mono-tabular">
                  {formatTime(currentTime)} / {formatTime(DOCUMENTARY_CHARACTER.totalDurationSec)}
                </span>
              </div>

              <div
                className="grid grid-cols-5 gap-1.5 mb-2"
                role="tablist"
                aria-label="Դրվագների ժամանակացույց"
              >
                {DOCUMENTARY_EPISODES.map((ep) => {
                  const isActive = ep.id === activeEpisode.id;
                  const isCompleted = currentTime >= ep.endSec;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => handleSelectEpisodeClean(ep)}
                      className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                        isActive
                          ? 'bg-emerald-50 border-emerald-700 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-mono-tabular">
                        <span className={isActive ? 'text-emerald-800 font-semibold' : 'text-slate-500'}>
                          {ep.code}
                        </span>
                        <span className="hidden sm:inline text-[11px] text-slate-500">
                          {ep.timeRange}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 transition-transform duration-150 origin-left"
                          style={{
                            transform: `scaleX(${
                              isCompleted ? 1 : isActive ? episodeProgressPct / 100 : 0
                            })`,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <input
                type="range"
                min={0}
                max={DOCUMENTARY_CHARACTER.totalDurationSec}
                step={0.5}
                value={currentTime}
                onChange={(e) => {
                  setAudioCurrentTime(0);
                  setAudioDuration(null);
                  setCurrentTime(Number(e.target.value));
                }}
                aria-label="Ֆիլմի ժամանակացույց"
                className="w-full accent-emerald-700 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>

            {/* Control Row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={isExporting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>
                    {isPlaying ? 'Դադար' : currentTime > 0 ? 'Շարունակել' : 'Դիտել տեսանյութը'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrevEpisode}
                  disabled={activeEpisode.id === 1 || isExporting}
                  aria-label="Նախորդ դրվագ"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleNextEpisode}
                  disabled={
                    activeEpisode.id === DOCUMENTARY_EPISODES.length || isExporting
                  }
                  aria-label="Հաջորդ դրվագ"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isExporting}
                  aria-label="Վերսկսել"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Հաղորդավարի ձայն"
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value as VoiceChoice)}
                  className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    voiceEnabled
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  <span>Հայերեն ձայն</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlaybackRate((r) => (r === 1 ? 1.25 : 1))}
                  className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 text-xs font-mono-tabular font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {playbackRate}x
                </button>

                <button
                  type="button"
                  onClick={() => setShowSubtitles((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showSubtitles
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Subtitles className="w-4 h-4" />
                  <span>Տիտրեր</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportVideo}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isExporting ? 'Կանգնեցնել' : 'Ներբեռնել (.mp4)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTheater}
                  aria-label="Ընդլայնել էկրանը"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {isTheaterExpanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone: Active Episode Context & Concept Deck (35%) */}
        <aside className="lg:col-span-4 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 border-b border-slate-200 pb-3">
              <span>Դրվագ {activeEpisode.code} / 05</span>
              <span className="font-mono-tabular">{activeEpisode.timeRange}</span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                {activeEpisode.title}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {activeEpisode.keyTakeaway}
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="text-xs font-medium text-slate-500">Առանցքային փաստ</div>
              <div className="text-2xl font-semibold font-mono-tabular text-emerald-800">
                {activeEpisode.keyMetricValue}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {activeEpisode.keyMetricLabel}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">Պատկեր և շարժում</div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {activeEpisode.visualDirection}
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-800">Կադրից դուրս հայերեն խոսք</div>
              <p className="text-sm text-slate-800 leading-relaxed">«{activeEpisode.voiceover}»</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-500">
            <span>{DOCUMENTARY_CHARACTER.totalDurationLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">Աշտարակ համայնք</span>
          </div>
        </aside>
      </div>
    </section>
  );
};

function awaitingRequestExists(
  map: Record<string, Promise<string>>,
  key: string
): boolean {
  return Object.prototype.hasOwnProperty.call(map, key);
}
