import { useState } from 'react';
import { Download, KeyRound, RotateCcw, X } from 'lucide-react';
import { translations } from '../i18n/translations';
import { getGeminiApiKey, setGeminiApiKey } from '../services/storage';
import type { Language } from '../types/civic';

interface SettingsModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onResetDemo: () => void;
}

export function SettingsModal({
  open,
  lang,
  onClose,
  onExportJson,
  onExportCsv,
  onResetDemo,
}: SettingsModalProps) {
  const t = translations[lang];
  const [apiKey, setApiKey] = useState(() => getGeminiApiKey());
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const handleSave = () => {
    setGeminiApiKey(apiKey);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/70 p-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] backdrop-blur-sm sm:p-4">
      <div className="max-h-[90vh] max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-4 pb-safe sm:p-5">
          {/* Optional Gemini Key */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <KeyRound className="h-3.5 w-3.5 text-emerald-500" />
              {t.apiKeyLabel}
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIza..."
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-xs text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="button"
                onClick={handleSave}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                {t.save}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t.apiKeyHint}
            </p>
            {savedNotice && (
              <p className="mt-1 text-[11px] font-semibold text-emerald-500">
                Saved to sessionStorage.
              </p>
            )}
          </div>

          {/* Data Export */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              Data Export & Portability
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportJson}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5 text-sky-500" />
                {t.exportJson}
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:border-emerald-500 dark:border-slate-700 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5 text-emerald-500" />
                {t.exportCsv}
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.resetDemo}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
