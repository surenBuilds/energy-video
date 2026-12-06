import React, { useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import {
  DOCUMENTARY_EPISODES,
  MASTER_DOCUMENTARY_PROMPT,
  STYLE_BASE_PROMPT,
} from '../data/documentaryData';

type StyleAttachmentMode = 'prefix' | 'suffix' | 'none';

export const PromptStudio: React.FC = () => {
  const [styleMode, setStyleMode] = useState<StyleAttachmentMode>('prefix');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const assemblePrompt = (scenePrompt: string): string => {
    if (styleMode === 'prefix') return `${STYLE_BASE_PROMPT} ${scenePrompt}`;
    if (styleMode === 'suffix') return `${scenePrompt} ${STYLE_BASE_PROMPT}`;
    return scenePrompt;
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleCopyAllPrompts = () => {
    const allText = [
      `Style Base:\n${STYLE_BASE_PROMPT}`,
      ...DOCUMENTARY_EPISODES.map(
        (ep) => `${ep.promptTitle}\n${assemblePrompt(ep.aiPrompt)}`
      ),
      `Master Prompt:\n${MASTER_DOCUMENTARY_PROMPT}`,
    ].join('\n\n---\n\n');

    handleCopy('all', allText);
  };

  return (
    <section id="prompts" className="scroll-mt-20 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium text-emerald-800 tracking-wide">
            04. ԱԲ տեսանյութի գեներացում
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
            Տեսանյութի պրոմտերի ստուդիա
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 max-w-2xl">
            Պատրաստի անգլերեն պրոմտեր ԱԲ տեսագեներատորների համար՝ ընդհանուր ոճային բազայի ավտոմատ կցմամբ։
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAllPrompts}
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedKey === 'all' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copiedKey === 'all' ? 'Բոլորը պատճենված են' : 'Պատճենել բոլոր պրոմտերը'}</span>
        </button>
      </div>

      {/* Style Base Configuration Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Ընդհանուր ոճային բազա (կցվում է յուրաքանչյուր դրվագի պրոմտին)
            </h3>
            <p className="font-mono-tabular text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
              {STYLE_BASE_PROMPT}
            </p>
          </div>

          {/* Interactive Segmented Control */}
          <div className="shrink-0 space-y-1.5">
            <div className="text-xs font-medium text-slate-500">Ոճային բազայի դիրքը</div>
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200"
              role="group"
              aria-label="Ոճային բազայի կցման դիրք"
            >
              <button
                type="button"
                onClick={() => setStyleMode('prefix')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  styleMode === 'prefix'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Կցել սկզբում
              </button>
              <button
                type="button"
                onClick={() => setStyleMode('suffix')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  styleMode === 'suffix'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Կցել վերջում
              </button>
              <button
                type="button"
                onClick={() => setStyleMode('none')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  styleMode === 'none'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Առանց բազայի
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Scene Prompts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DOCUMENTARY_EPISODES.map((ep) => {
          const assembled = assemblePrompt(ep.aiPrompt);
          const key = `ep-${ep.id}`;
          const isCopied = copiedKey === key;

          return (
            <div
              key={ep.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 font-mono-tabular">
                    Դրվագ {ep.code} · {ep.timeRange}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(key, assembled)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{isCopied ? 'Պատճենված է' : 'Պատճենել'}</span>
                  </button>
                </div>

                <h3 className="text-sm font-semibold text-slate-900">{ep.promptTitle}</h3>
                <p className="font-mono-tabular text-xs leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  {assembled}
                </p>
              </div>
            </div>
          );
        })}

        {/* Master Full Prompt (Section 3) */}
        <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Մեկ ամբողջական պրոմտ</span>
              </span>
              <button
                type="button"
                onClick={() => handleCopy('master', MASTER_DOCUMENTARY_PROMPT)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'master' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-300" />
                )}
                <span>{copiedKey === 'master' ? 'Պատճենված է' : 'Պատճենել'}</span>
              </button>
            </div>

            <h3 className="text-sm font-semibold text-white">
              Ամբողջական սցենար և կադրեր գեներացնող գործիքի համար
            </h3>
            <p className="font-mono-tabular text-xs leading-relaxed text-slate-200 bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
              {MASTER_DOCUMENTARY_PROMPT}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
