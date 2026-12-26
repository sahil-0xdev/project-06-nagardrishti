import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Flame,
  Layers,
  Leaf,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Route,
  ThumbsUp,
  X,
} from 'lucide-react';
import { formatRelativeHours, isSlaBreachedOrAtRisk } from '../algorithms/geo';
import { CATEGORY_COLORS, SEVERITY_COLORS, translations } from '../i18n/translations';
import type {
  CityOptimizationSummary,
  Grievance,
  GrievanceCategory,
  GrievanceStatus,
  HotspotCluster,
  Language,
  SimulationState,
} from '../types/civic';

export interface MapLayerVisibility {
  hotspots: boolean;
  grievances: boolean;
  bins: boolean;
  routes: boolean;
  drone: boolean;
  riskZones: boolean;
}

interface OverviewSidebarProps {
  lang: Language;
  onClose?: () => void;
  grievances: Grievance[];
  filteredGrievances: Grievance[];
  hotspots: HotspotCluster[];
  optimization: CityOptimizationSummary;
  categoryFilter: GrievanceCategory | 'all';
  onCategoryFilter: (cat: GrievanceCategory | 'all') => void;
  statusFilter: GrievanceStatus | 'all';
  onStatusFilter: (status: GrievanceStatus | 'all') => void;
  minSeverity: number;
  onMinSeverity: (sev: number) => void;
  layers: MapLayerVisibility;
  onToggleLayer: (layer: keyof MapLayerVisibility) => void;
  sim: SimulationState;
  onToggleSim: () => void;
  onResetSim: () => void;
  onFocusHotspot: (hs: HotspotCluster) => void;
  onFocusGrievance: (g: Grievance) => void;
  onResolveGrievance: (id: string) => void;
  onUpvoteGrievance: (id: string) => void;
  onUploadAfterPhoto: (id: string, file: File) => void;
  onCitizenConfirm: (id: string) => void;
}

const ALL_CATEGORIES: GrievanceCategory[] = [
  'waste',
  'waterlogging',
  'pothole',
  'streetlight',
  'drainage',
  'air_dust',
];

export function OverviewSidebar({
  lang,
  onClose,
  grievances,
  filteredGrievances,
  hotspots,
  optimization,
  categoryFilter,
  onCategoryFilter,
  statusFilter,
  onStatusFilter,
  minSeverity,
  onMinSeverity,
  layers,
  onToggleLayer,
  sim,
  onToggleSim,
  onResetSim,
  onFocusHotspot,
  onFocusGrievance,
  onResolveGrievance: _onResolveGrievance,
  onUpvoteGrievance,
  onUploadAfterPhoto,
  onCitizenConfirm,
}: OverviewSidebarProps) {
  const t = translations[lang];
  const openCount = grievances.filter((g) => g.status !== 'resolved').length;
  const slaRiskCount = grievances.filter(
    (g) => g.status !== 'resolved' && isSlaBreachedOrAtRisk(g.createdAt, g.slaHours),
  ).length;

  return (
    <aside className="relative flex h-full flex-col overflow-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white/90 text-slate-700 shadow-sm backdrop-blur md:hidden dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2 border-b border-slate-200 p-3 dark:border-slate-800/80">
        <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-900/80 dark:ring-slate-800">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>{t.activeGrievances}</span>
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{openCount}</div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-900/80 dark:ring-slate-800">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>{t.hotspotsDetected}</span>
            <Flame className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-300">
            {hotspots.length}
          </div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200 dark:bg-slate-900/80 dark:ring-slate-800">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>{t.slaAtRisk}</span>
            <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
            {slaRiskCount}
          </div>
        </div>
        <div className="rounded-xl bg-[#0b3c6d]/5 p-2.5 ring-1 ring-[#0b3c6d]/25">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#0b3c6d] dark:text-[#7dd3a8]">
            <span>{t.co2Saved}</span>
            <Leaf className="h-3.5 w-3.5 text-[#138808]" />
          </div>
          <div className="mt-1 text-xl font-bold text-[#0b3c6d] dark:text-[#7dd3a8]">
            {optimization.totalCo2SavedKg.toFixed(1)}{' '}
            <span className="text-xs font-medium">kg</span>
          </div>
        </div>
      </div>

      {/* Simulation Controls */}
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onToggleSim}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
            sim.running
              ? 'bg-amber-500/20 text-amber-700 ring-1 ring-amber-500/40 hover:bg-amber-500/30 dark:text-amber-300'
              : 'bg-[#0b3c6d]/10 text-[#0b3c6d] ring-1 ring-[#0b3c6d]/30 hover:bg-[#0b3c6d]/15 dark:text-[#7dd3a8]'
          }`}
        >
          {sim.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {sim.running ? t.pauseSim : t.startSim}
        </button>
        <button
          type="button"
          onClick={onResetSim}
          title={t.resetSim}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-600 hover:border-[#0b3c6d] hover:text-[#0b3c6d] dark:border-slate-700 dark:text-slate-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <div className="hidden items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-mono font-medium text-slate-600 sm:flex dark:bg-slate-900 dark:text-slate-300">
          <Route className="h-3 w-3 text-[#138808]" />-{optimization.totalSavedPercent}%
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 pb-safe">
        {/* Layer toggles */}
        <section>
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Layers className="h-3.5 w-3.5" />
            {t.layers}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['hotspots', t.layerHotspots],
                ['riskZones', lang === 'hi' ? 'जोखिम क्षेत्र' : 'Risk Zones'],
                ['grievances', t.layerGrievances],
                ['bins', t.layerBins],
                ['routes', t.layerRoutes],
                ['drone', t.layerDrone],
              ] as [keyof MapLayerVisibility, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onToggleLayer(key)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition ${
                  layers[key]
                    ? 'bg-slate-900 text-white dark:bg-[#0b3c6d]/10 dark:text-[#7dd3a8] dark:ring-1 dark:ring-[#0b3c6d]/30'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Filters */}
        <section className="grid grid-cols-2 gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilter(e.target.value as GrievanceCategory | 'all')}
            aria-label={t.allCategories}
            className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">{t.allCategories}</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t.categories[c]}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilter(e.target.value as GrievanceStatus | 'all')}
            aria-label={t.allStatuses}
            className="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="all">{t.allStatuses}</option>
            <option value="open">{t.statuses.open}</option>
            <option value="clustered">{t.statuses.clustered}</option>
            <option value="dispatched">{t.statuses.dispatched}</option>
            <option value="resolved">{t.statuses.resolved}</option>
          </select>
          <div className="col-span-2 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.minSeverity} ≥ P{minSeverity}
            </span>
            <input
              type="range"
              min={1}
              max={5}
              value={minSeverity}
              onChange={(e) => onMinSeverity(Number(e.target.value))}
              className="h-1 flex-1 accent-[#0b3c6d]"
            />
          </div>
        </section>

        {/* Ranked Hotspots */}
        <section>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.priorityHotspots}
          </h2>
          {hotspots.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500 dark:border-slate-700">
              {t.noHotspots}
            </p>
          ) : (
            <div className="space-y-2">
              {hotspots.map((hs) => (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => onFocusHotspot(hs)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-amber-500/60 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-amber-400/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {hs.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300">
                      {hs.priorityScore}/100
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                    <span>{hs.reportCount} reports</span>
                    <span>Avg P{hs.avgSeverity}</span>
                    <span>~{hs.totalEstimatedKg} kg</span>
                    <span
                      className="inline-flex items-center gap-1 font-medium"
                      style={{ color: CATEGORY_COLORS[hs.dominantCategory] }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[hs.dominantCategory] }}
                      />
                      {t.categories[hs.dominantCategory]}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Filtered Grievance Feed */}
        <section>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.layerGrievances} ({filteredGrievances.length})
          </h2>
          <div className="space-y-2">
            {filteredGrievances.map((g) => {
              const atRisk = g.status !== 'resolved' && isSlaBreachedOrAtRisk(g.createdAt, g.slaHours);
              return (
                <div
                  key={g.id}
                  onClick={() => onFocusGrievance(g)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onFocusGrievance(g);
                  }}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-[#0b3c6d]/40 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-[#0b3c6d]/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: SEVERITY_COLORS[g.severity] }}
                        >
                          P{g.severity}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">{g.ticketCode}</span>
                        {atRisk && (
                          <span className="rounded bg-rose-500/15 px-1 text-[9px] font-semibold text-rose-500">
                            SLA!
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-xs font-medium text-slate-900 dark:text-slate-100">
                        {g.title}
                      </h3>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                    <span>
                      {t.categories[g.category]} · {formatRelativeHours(g.createdAt, lang)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onUpvoteGrievance(g.id); }}
                        className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-2 py-1 font-medium text-slate-700 hover:bg-sky-500/20 hover:text-sky-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-sky-300"
                      >
                        <ThumbsUp className="h-2.5 w-2.5" />
                        {g.upvotes}
                      </button>
                      {g.status !== 'resolved' ? (
                        <>
                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[#0b3c6d]/10 px-2 py-1 font-medium text-[#0b3c6d] hover:bg-[#0b3c6d]/20 dark:text-[#7dd3a8]"
                            title={t.verifyFix}
                          >
                            <Camera className="h-2.5 w-2.5" />
                            <span className="hidden sm:inline">{t.verifyFix}</span>
                            <input type="file" accept="image/*" capture="environment" className="hidden"
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) onUploadAfterPhoto(g.id, f); e.currentTarget.value=''; }} />
                          </label>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); _onResolveGrievance(g.id); }}
                            className="rounded bg-[#138808]/10 px-2 py-1 font-medium text-[#138808] hover:bg-[#138808]/20"
                          >
                            {t.markResolved}
                          </button>
                        </>
                      ) : (
                        <span className="rounded bg-[#0b3c6d]/10 px-1.5 py-0.5 font-semibold text-[#0b3c6d] dark:text-[#7dd3a8]">
                          {t.statuses.resolved}
                        </span>
                      )}
                    </div>
                  </div>
                  {g.proofOfFix && (
                    <div className={`mt-2 rounded-lg border px-2 py-1.5 text-[10px] ${
                      g.proofOfFix.aiVerdict === 'verified' ? 'border-[#0b3c6d]/20 bg-[#0b3c6d]/5 text-[#0b3c6d] dark:text-[#7dd3a8]'
                      : g.proofOfFix.aiVerdict === 'suspicious' ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'}`}>
                      <div className="flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="h-3 w-3" />
                        {g.proofOfFix.aiVerdict === 'verified' ? t.proofVerified : g.proofOfFix.aiVerdict === 'suspicious' ? t.proofSuspicious : t.proofRejected}
                        <span className="ml-auto font-mono">{g.proofOfFix.aiScore}/100</span>
                      </div>
                      <p className="mt-0.5 leading-relaxed opacity-90 line-clamp-2">{g.proofOfFix.aiReason}</p>
                      {g.status === 'resolved' && !g.proofOfFix.citizenVerified && (
                        <button type="button" onClick={(e)=>{e.stopPropagation(); onCitizenConfirm(g.id);}} className="mt-1 font-semibold underline underline-offset-2">{t.citizenConfirm}</button>
                      )}
                      {g.proofOfFix.citizenVerified && <div className="mt-1 font-semibold">✓ {t.citizenConfirmed}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
}
