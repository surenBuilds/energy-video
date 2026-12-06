import { useMemo, useState } from 'react';
import { DocumentaryPlayer } from './components/DocumentaryPlayer';
import { EnergySimulator } from './components/EnergySimulator';
import { PromptStudio } from './components/PromptStudio';
import { ScriptStudio } from './components/ScriptStudio';
import {
  DOCUMENTARY_CHARACTER,
  DOCUMENTARY_EPISODES,
  DocumentaryEpisode,
} from './data/documentaryData';

export default function App() {
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const activeEpisode = useMemo(() => {
    const found = DOCUMENTARY_EPISODES.find(
      (ep) => currentTime >= ep.startSec && currentTime < ep.endSec
    );
    return found ?? DOCUMENTARY_EPISODES[DOCUMENTARY_EPISODES.length - 1];
  }, [currentTime]);

  const handleSelectEpisode = (episode: DocumentaryEpisode) => {
    setCurrentTime(episode.startSec);
  };

  const handleJumpAndPlay = (episode: DocumentaryEpisode) => {
    setCurrentTime(episode.startSec);
    setIsPlaying(true);
    document.getElementById('screening')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleStartScreening = () => {
    if (currentTime >= DOCUMENTARY_CHARACTER.totalDurationSec) {
      setCurrentTime(0);
    }
    setIsPlaying(true);
    document.getElementById('screening')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-editorial"
          >
            Աշտարակ · Կանաչ Կադր
          </a>

          <nav
            aria-label="Հիմնական նավիգացիա"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#screening"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ֆիլմի դիտում
            </a>
            <a
              href="#simulator"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Հաշվիչ
            </a>
            <a
              href="#script"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Սցենար
            </a>
            <a
              href="#prompts"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              ԱԲ պրոմտեր
            </a>
          </nav>

          <button
            type="button"
            onClick={handleStartScreening}
            className="px-4 py-2 min-h-[40px] text-xs sm:text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            Սկսել դիտումը
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-16">
        {/* Editorial Hero Header */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Աշտարակ համայնք</span>
            <span aria-hidden="true">·</span>
            <span>Վավերագրական կրթական նախագիծ</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{DOCUMENTARY_CHARACTER.totalDurationLabel}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-slate-900 leading-[1.15] tracking-tight">
                Ինչպես մեր կենցաղում ձևավորել էներգախնայողության մշակույթ
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Կերպարը՝ {DOCUMENTARY_CHARACTER.role} ({DOCUMENTARY_CHARACTER.traits})։{' '}
                {DOCUMENTARY_CHARACTER.audience}։
              </p>
            </div>
          </div>

          <DocumentaryPlayer
            currentTime={currentTime}
            setCurrentTime={setCurrentTime}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            activeEpisode={activeEpisode}
            onSelectEpisode={handleSelectEpisode}
          />
        </section>

        {/* Interactive Household Energy & Habit Simulator */}
        <EnergySimulator />

        {/* Full 5-Episode Documentary Script */}
        <ScriptStudio
          activeEpisodeId={activeEpisode.id}
          onJumpToEpisode={handleJumpAndPlay}
        />

        {/* AI Video Prompts Studio */}
        <PromptStudio />
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>Աշտարակ · Էներգախնայողության մշակույթ</span>
          <span>Տեղական քայլերից դեպի Փարիզի համաձայնագրի կլիմայական նպատակներ</span>
        </div>
      </footer>
    </div>
  );
}
