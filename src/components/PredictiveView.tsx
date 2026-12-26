import { AlertTriangle, CloudRain, MapPin, Shield, Siren, Sparkles } from 'lucide-react';
import { translations } from '../i18n/translations';
import type { CityRiskForecast, Language, PredictiveRiskZone } from '../types/civic';

interface PredictiveViewProps {
  lang: Language;
  forecast: CityRiskForecast;
  onFocusZone: (z: PredictiveRiskZone) => void;
  onPreDeploy: (z: PredictiveRiskZone) => void;
  onPreDeployAll: () => void;
}

const RISK_COLORS: Record<string, string> = {
  low: '#10b981',
  medium: '#E6B332',
  high: '#f97316',
  critical: '#ef4444',
};

export function PredictiveView({ lang, forecast, onFocusZone, onPreDeploy, onPreDeployAll }: PredictiveViewProps) {
  const t = translations[lang];
  const overallColor = RISK_COLORS[forecast.overallRisk];
  const riskLabel = (lvl: string) =>
    lvl === 'critical' ? t.riskCritical : lvl === 'high' ? t.riskHigh : lvl === 'medium' ? t.riskMedium : t.riskLow;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'जोखिम स्कोर · 24–72 घंटे' : 'Risk score · 24–72h'}
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{t.predictiveTitle}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{t.predictiveSubtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={onPreDeployAll} className="rounded bg-[#123B65] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0e4f86]">Pre-deploy all high risk</button>
            <div className="flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: overallColor + '66', backgroundColor: overallColor + '12' }}>
            <Shield className="h-5 w-5" style={{ color: overallColor }} />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">{t.overallRisk}</div>
              <div className="text-sm font-bold" style={{ color: overallColor }}>{riskLabel(forecast.overallRisk)}</div>
            </div>
          </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"><CloudRain className="h-3.5 w-3.5 text-sky-500" />{t.rainfall24}</div>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{forecast.rainfallMm24h} <span className="text-xs font-medium text-slate-500">mm</span></div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"><CloudRain className="h-3.5 w-3.5 text-indigo-500" />{t.rainfall72}</div>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{forecast.rainfallMm72h} <span className="text-xs font-medium text-slate-500">mm</span></div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"><AlertTriangle className="h-3.5 w-3.5 text-amber-500" />{t.riskZones}</div>
            <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{forecast.zones.length}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-800">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"><Siren className="h-3.5 w-3.5 text-rose-500" />High/Critical</div>
            <div className="mt-1 text-lg font-bold text-rose-600 dark:text-rose-400">{forecast.zones.filter(z => z.riskLevel === 'high' || z.riskLevel === 'critical').length}</div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t.riskZones}</h3>
        {forecast.zones.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-slate-700">{t.noRiskZones}</p>
        )}
        {forecast.zones.map((z) => {
          const color = RISK_COLORS[z.riskLevel];
          return (
            <div key={z.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: color + '1f', color }}>
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{z.wardName} · {t.categories[z.predictedIssue]}</h4>
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide" style={{ backgroundColor: color + '1f', color }}>{riskLabel(z.riskLevel)}</span>
                      <span className="font-mono text-[11px] text-slate-500">{z.riskScore}/100</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <span>{t.predictedWindow}: <b className="text-slate-800 dark:text-slate-200">next {z.windowHours}h</b></span>
                      <span>{t.probability}: <b className="text-slate-800 dark:text-slate-200">{Math.round(z.probability * 100)}%</b></span>
                      <span>{t.expectedComplaints}: <b className="text-slate-800 dark:text-slate-200">~{z.expectedComplaints}</b></span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onFocusZone(z)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-[#123B65] dark:border-slate-700 dark:text-slate-200">Map</button>
                  <button type="button" onClick={() => onPreDeploy(z)} className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-400">{t.preDeploy}</button>
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{t.drivers}</div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                    {z.drivers.map((d, i) => <li key={i} className="flex gap-1.5"><span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-400" />{d}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border border-[#123B65]/15 bg-[#123B65]/5 p-3">
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#123B65] dark:text-[#8fd3b0]">{t.recommendedAction}</div>
                  <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">{lang === 'hi' ? z.recommendedActionHi : z.recommendedAction}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
