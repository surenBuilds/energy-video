import React, { useState } from 'react';
import { Check, Copy, Download, Play } from 'lucide-react';
import {
  DOCUMENTARY_CHARACTER,
  DOCUMENTARY_EPISODES,
  DocumentaryEpisode,
} from '../data/documentaryData';

interface ScriptStudioProps {
  activeEpisodeId: number;
  onJumpToEpisode: (episode: DocumentaryEpisode) => void;
}

export const ScriptStudio: React.FC<ScriptStudioProps> = ({
  activeEpisodeId,
  onJumpToEpisode,
}) => {
  const [copiedAll, setCopiedAll] = useState(false);

  const buildFullScriptText = () => {
    const header = [
      'Վավերագրական ֆիլմի սցենար (Կերպարով)',
      `Կերպարը՝ ${DOCUMENTARY_CHARACTER.role} (${DOCUMENTARY_CHARACTER.traits})`,
      `Նշանակություն՝ ${DOCUMENTARY_CHARACTER.audience}`,
      `Տևողությունը՝ ${DOCUMENTARY_CHARACTER.totalDurationLabel}`,
      '',
    ].join('\n');

    const body = DOCUMENTARY_EPISODES.map(
      (ep) =>
        `Դրվագ ${ep.id}. ${ep.title} (${ep.timeRange})\nՊատկեր. ${ep.visualDirection}\nԽոսք. «${ep.voiceover}»`
    ).join('\n\n');

    return `${header}\n${body}`;
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(buildFullScriptText());
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      setCopiedAll(false);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([buildFullScriptText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ashtarak-energy-documentary-script.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="script" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 tracking-wide">
            03. Լիարժեք սցենար և խոսք
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
            Վավերագրական ֆիլմի 5 դրվագները
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
            Կերպարը՝ {DOCUMENTARY_CHARACTER.role} · {DOCUMENTARY_CHARACTER.traits} ·{' '}
            {DOCUMENTARY_CHARACTER.totalDurationLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyScript}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedAll ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Copy className="w-4 h-4 text-slate-600" />
            )}
            <span>{copiedAll ? 'Սցենարը պատճենված է' : 'Պատճենել սցենարը'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ներբեռնել (.txt)</span>
          </button>
        </div>
      </div>

      {/* Editorial Script Table / List */}
      <div className="space-y-4">
        {DOCUMENTARY_EPISODES.map((ep) => {
          const isCurrent = ep.id === activeEpisodeId;
          return (
            <article
              key={ep.id}
              className={`bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
                isCurrent ? 'border-emerald-700' : 'border-slate-200'
              }`}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Thumbnail & Time Meta */}
                <div className="lg:col-span-3 space-y-3">
                  <div className="aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                    <img
                      src={ep.imageUrl}
                      alt={ep.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-700">Դրվագ {ep.code}</span>
                    <span className="font-mono-tabular">{ep.timeRange}</span>
                  </div>
                </div>

                {/* Script Content */}
                <div className="lg:col-span-9 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <h3 className="text-lg sm:text-xl font-semibold text-slate-900">
                      {ep.code}. {ep.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onJumpToEpisode(ep)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-700 text-white'
                          : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isCurrent ? 'Ընթացիկ կադրում' : 'Դիտել կադրում'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    <div className="md:col-span-5 space-y-1">
                      <div className="text-xs font-semibold text-slate-500">Պատկեր</div>
                      <p className="text-sm text-slate-600 leading-relaxed">{ep.visualDirection}</p>
                    </div>
                    <div className="md:col-span-7 space-y-1">
                      <div className="text-xs font-semibold text-emerald-800">Խոսք (Կադրից դուրս պատմում)</div>
                      <p className="text-sm sm:text-base text-slate-900 leading-relaxed">
                        «{ep.voiceover}»
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
