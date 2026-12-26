import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Fuel,
  Leaf,
  Pause,
  Play,
  RefreshCw,
  Route,
  Send,
  Truck,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import type {
  CityOptimizationSummary,
  Language,
  SimulationState,
} from '../types/civic';

interface RoutingViewProps {
  lang: Language;
  optimization: CityOptimizationSummary;
  sim: SimulationState;
  onToggleSim: () => void;
  onReoptimize: () => void;
  onDispatchFleet: () => void;
  binThreshold: number;
  onBinThresholdChange: (val: number) => void;
}

export function RoutingView({
  lang,
  optimization,
  sim,
  onToggleSim,
  onReoptimize,
  onDispatchFleet,
  binThreshold,
  onBinThresholdChange,
}: RoutingViewProps) {
  const t = translations[lang];

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#123B65]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#123B65] ring-1 ring-[#123B65]/25 dark:text-[#8fd3b0]">
            <Cpu className="h-3.5 w-3.5" />
            Nearest-Neighbor + 2-Opt VRP Solver
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
            {t.optimizationTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {t.optimizationSubtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
            <span>Bin fill ≥ {binThreshold}%</span>
            <input
              type="range"
              min={30}
              max={90}
              step={5}
              value={binThreshold}
              onChange={(e) => onBinThresholdChange(Number(e.target.value))}
              className="w-20 accent-[#123B65]"
            />
          </label>
          <button
            type="button"
            onClick={onReoptimize}
            className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition hover:border-[#123B65] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.reoptimize}
          </button>
          <button
            type="button"
            onClick={onToggleSim}
            className="flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-700 ring-1 ring-sky-500/40 hover:bg-sky-500/25 dark:text-sky-300"
          >
            {sim.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {sim.running ? t.pauseSim : t.startSim}
          </button>
          <button
            type="button"
            onClick={onDispatchFleet}
            className="flex items-center gap-1.5 rounded-xl bg-[#123B65] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#123B65]/20 hover:bg-[#0e4f86]"
          >
            <Send className="h-3.5 w-3.5" />
            {t.dispatchAll}
          </button>
        </div>
      </div>

      {/* Benchmark KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.baselineDist}</div>
          <div className="mt-1 text-lg font-bold text-slate-700 line-through decoration-rose-400 dark:text-slate-300">
            {optimization.totalBaselineKm} km
          </div>
        </div>
        <div className="rounded-xl border border-[#123B65]/30 bg-[#123B65]/5 p-3.5">
          <div className="text-[11px] text-[#123B65] dark:text-[#8fd3b0]">{t.optimizedDist}</div>
          <div className="mt-1 text-lg font-bold text-[#123B65] dark:text-[#d7efe3]">
            {optimization.totalOptimizedKm} km
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Route className="h-3 w-3 text-[#42B86A]" />
            {t.distanceSaved}
          </div>
          <div className="mt-1 text-lg font-bold text-[#123B65] dark:text-[#42B86A]">
            -{optimization.totalSavedKm} km ({optimization.totalSavedPercent}%)
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Leaf className="h-3 w-3 text-[#42B86A]" />
            {t.co2Saved}
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            {optimization.totalCo2SavedKg} kg
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <Fuel className="h-3 w-3 text-amber-400" />
            {t.fuelSaved}
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            ₹{optimization.totalFuelSavedInr}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            {t.solverRuntime} / {t.twoOptSwaps}
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-sky-600 dark:text-sky-300">
            {optimization.solverRuntimeMs}ms · {optimization.twoOptSwaps}
          </div>
        </div>
      </div>
      <p className="-mt-2 text-[11px] leading-5 text-slate-500">
        {lang === 'hi'
          ? 'दूरी की तुलना हर ट्रक के समान स्टॉप सेट पर होती है। बचत निकटतम-पड़ोसी क्रम और 2-Opt दोनों से आ सकती है; स्वैप संख्या केवल स्वीकार किए गए 2-Opt बदलाव गिनती है।'
          : 'Distances compare the same stop set per truck. Savings can come from nearest-neighbor ordering and 2-Opt; the swap count only includes accepted 2-Opt reversals.'}
      </p>

      {/* Per-Truck Route Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {optimization.routes.map((r) => (
          <div
            key={r.truck.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/70"
          >
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-950"
                    style={{ backgroundColor: r.color }}
                  >
                    <Truck className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {r.truck.callsign}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {r.truck.driverName} · {r.truck.fuelType}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-[#123B65]/10 px-2 py-0.5 text-[10px] font-bold text-[#123B65] dark:text-[#8fd3b0]">
                  -{r.distanceSavedPercent}%
                </span>
              </div>

              {/* Load bar */}
              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>{t.utilization}</span>
                  <span className="font-mono font-semibold">
                    {r.totalLoadKg}/{r.truck.capacityKg} kg ({r.utilizationPercent}%)
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${r.utilizationPercent}%`,
                      backgroundColor: r.utilizationPercent > 90 ? '#f43f5e' : r.color,
                    }}
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-lg bg-slate-50 p-1.5 dark:bg-slate-950">
                  <div className="text-slate-500">Dist</div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {r.optimizedDistanceKm} km
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-1.5 dark:bg-slate-950">
                  <div className="text-slate-500">ETA</div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {r.estimatedMinutes} min
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-1.5 dark:bg-slate-950">
                  <div className="text-slate-500">CO₂↓</div>
                  <div className="font-bold text-[#123B65] dark:text-[#42B86A]">
                    {r.co2SavedKg} kg
                  </div>
                </div>
              </div>
            </div>

            {/* Manifest */}
            <div className="flex-1 p-4">
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.manifest} ({r.stops.length} pts)
              </div>
              <div className={`mb-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-semibold ${r.stopSetMatched ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                {r.stopSetMatched ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                {r.stopSetMatched
                  ? (lang === 'hi' ? 'बेसलाइन और ऑप्टिमाइज़्ड में समान स्टॉप' : 'Baseline and optimized use the same stops')
                  : (lang === 'hi' ? 'स्टॉप सेट मेल नहीं — बेसलाइन रूट रखा' : 'Stop sets differ — baseline route kept')}
              </div>
              <ol className="space-y-2 border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                {r.stops.map((stop, idx) => (
                  <li key={stop.id} className="relative text-xs">
                    <span
                      className="absolute -left-[18px] top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900"
                      style={{
                        backgroundColor:
                          stop.kind === 'depot'
                            ? '#10b981'
                            : stop.kind === 'transfer'
                              ? '#38bdf8'
                              : stop.kind === 'hotspot'
                                ? '#E6B332'
                                : '#cbd5e1',
                      }}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {idx + 1}. {stop.label}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        +{stop.etaMinutes}m
                      </span>
                    </div>
                    {stop.demandKg > 0 && (
                      <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <CheckCircle2 className="h-2.5 w-2.5 text-[#42B86A]" />
                        +{stop.demandKg} kg · total {stop.cumulativeLoadKg} kg
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
