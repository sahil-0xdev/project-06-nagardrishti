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
import { useState } from 'react';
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
  city?: { wards: { id: string; name: string; nameHi: string }[] };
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
  selectedWardId?: string;
  onSelectWard?: (wardId: string) => void;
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
  city,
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
  selectedWardId,
  onSelectWard,
  onFocusHotspot,
  onFocusGrievance,
  onResolveGrievance: _onResolveGrievance,
  onUpvoteGrievance,
  onUploadAfterPhoto,
  onCitizenConfirm,
}: OverviewSidebarProps) {
  const t = translations[lang];
  const [wardQuery, setWardQuery] = useState('');
  const [wardSort, setWardSort] = useState<'score'|'open'|'name'>('score');
  const openCount = grievances.filter((g) => g.status !== 'resolved').length;
  const slaRiskCount = grievances.filter(
    (g) => g.status !== 'resolved' && isSlaBreachedOrAtRisk(g.createdAt, g.slaHours),
  ).length;

  return (
    <aside className="relative flex h-full flex-col overflow-hidden border-r border-[#E4E8ED] bg-white">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E8ED] bg-white/95 text-[#202938] shadow-sm backdrop-blur md:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2 border-b border-[#E4E8ED] p-3">
        <div className="rounded-xl bg-[#F5F7FA] p-2.5 ring-1 ring-[#E4E8ED]">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#737D89]">
            <span>{t.activeGrievances}</span>
            <MapPin className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-[#202938]">{openCount}</div>
        </div>
        <div className="rounded-xl bg-[#F5F7FA] p-2.5 ring-1 ring-[#E4E8ED]">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#737D89]">
            <span>{t.hotspotsDetected}</span>
            <Flame className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-[#E99A43]">
            {hotspots.length}
          </div>
        </div>
        <div className="rounded-xl bg-[#F5F7FA] p-2.5 ring-1 ring-[#E4E8ED]">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#737D89]">
            <span>{t.slaAtRisk}</span>
            <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1 text-xl font-bold text-[#DC5555]">
            {slaRiskCount}
          </div>
        </div>
        <div className="rounded-xl bg-[#EAF4FF] p-2.5 ring-1 ring-[#cfe3fb]">
          <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-[#0755B5]">
            <span>{t.co2Saved}</span>
            <Leaf className="h-3.5 w-3.5 text-[#42B86A]" />
          </div>
          <div className="mt-1 text-xl font-bold text-[#0755B5]">
            {optimization.totalCo2SavedKg.toFixed(1)}{' '}
            <span className="text-xs font-medium">kg</span>
          </div>
        </div>
      </div>

      {/* Simulation Controls */}
      <div className="flex items-center gap-2 border-b border-[#E4E8ED] px-3 py-2">
        <button
          type="button"
          onClick={onToggleSim}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
            sim.running
              ? 'bg-[#fff4e5] text-[#c97a1a] ring-1 ring-[#E99A43]/40 hover:bg-[#fdeccc]'
              : 'bg-[#EAF4FF] text-[#0755B5] ring-1 ring-[#0755B5]/25 hover:bg-[#dcebfb]'
          }`}
        >
          {sim.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {sim.running ? t.pauseSim : t.startSim}
        </button>
        <button
          type="button"
          onClick={onResetSim}
          title={t.resetSim}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E8ED] text-[#737D89] hover:border-[#0755B5] hover:text-[#0755B5]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <div className="hidden items-center gap-1 rounded-lg bg-[#F5F7FA] px-2 py-1 text-[10px] font-mono font-medium text-[#737D89] sm:flex ring-1 ring-[#E4E8ED]">
          <Route className="h-3 w-3 text-[#42B86A]" />-{optimization.totalSavedPercent}%
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 pb-safe">
        {/* Layer toggles */}
        <section>
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#737D89]">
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
                    ? 'bg-[#123B65] text-white'
                    : 'bg-[#F5F7FA] text-[#737D89] ring-1 ring-[#E4E8ED]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Wards (GIS) */}
        {city?.wards && (() => {
          const wardRows = city.wards.map((w) => {
            const items = grievances.filter((g) => g.wardId === w.id);
            const open = items.filter((g) => g.status !== 'resolved').length;
            const avgSev = items.length ? items.reduce((a,g)=>a+g.severity,0)/items.length : 0;
            const score = Math.min(100, Math.round(avgSev*12 + open*4));
            return { ...w, open, score };
          });
          const critical = wardRows.filter((w)=>w.score>=70).length;
          const elevated = wardRows.filter((w)=>w.score>=40 && w.score<70).length;
          const watch = wardRows.filter((w)=>w.score<40).length;
          const q = wardQuery.trim().toLowerCase();
          const filtered = wardRows
            .filter((w)=> !q || (lang==='hi'?w.nameHi:w.name).toLowerCase().includes(q) || w.name.toLowerCase().includes(q))
            .sort((a,b)=> wardSort==='open' ? b.open-a.open || b.score-a.score : wardSort==='score' ? b.score-a.score : (lang==='hi'?a.nameHi:a.nameHi).localeCompare(lang==='hi'?b.nameHi:b.name));
          return (
          <section>
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#737D89]">
              <span>{lang === 'hi' ? 'वार्ड' : 'Wards'}</span>
              <span className="font-normal normal-case text-[#737D89]">{city.wards.length}</span>
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5 text-[10px]">
              <span className="rounded-full bg-[#fdebec] px-2 py-0.5 font-semibold text-[#DC5555]">Critical {critical}</span>
              <span className="rounded-full bg-[#fff4e5] px-2 py-0.5 font-semibold text-[#c97a1a]">Elevated {elevated}</span>
              <span className="rounded-full bg-[#eaf7ef] px-2 py-0.5 font-semibold text-[#2f8f57]">Watch {watch}</span>
            </div>
            <div className="mb-2 flex gap-1.5">
              <input value={wardQuery} onChange={(e)=>setWardQuery(e.target.value)} placeholder={lang==='hi'?'वार्ड खोजें...':'Search ward...'} className="min-w-0 flex-1 rounded-lg border border-[#E4E8ED] bg-white px-2 py-1.5 text-[11px] text-[#202938] outline-none focus:border-[#0755B5]" />
              <select value={wardSort} onChange={(e)=>setWardSort(e.target.value as 'score'|'open'|'name')} className="rounded-lg border border-[#E4E8ED] bg-white px-2 py-1.5 text-[11px] text-[#202938]">
                <option value="score">Anomaly</option>
                <option value="open">Volume</option>
                <option value="name">A–Z</option>
              </select>
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
              {filtered.map((w) => {
                const active = selectedWardId === w.id;
                return (
                  <button key={w.id} type="button" onClick={() => onSelectWard?.(w.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[11px] transition ${active ? 'bg-[#EAF4FF] text-[#0755B5] ring-1 ring-[#0755B5]/20' : 'bg-[#F5F7FA] text-[#202938] hover:bg-[#eef3f8]'}`}>
                    <div className="min-w-0">
                      <div className="truncate font-medium">{lang === 'hi' ? w.nameHi : w.name}</div>
                      <div className="mt-0.5 text-[10px] text-[#737D89]">{lang==='hi'?'स्कोर':'Score'} {w.score} · {lang==='hi'?'खुले':'Open'} {w.open}</div>
                    </div>
                    <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${w.score>=70 ? 'bg-[#fdebec] text-[#DC5555]' : w.score>=40 ? 'bg-[#fff4e5] text-[#c97a1a]' : 'bg-[#eaf7ef] text-[#2f8f57]'}`}>{w.open}</span>
                  </button>
                );
              })}
            </div>
          </section>
          );
        })()}

        {/* Filters */}
        <section className="grid grid-cols-2 gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilter(e.target.value as GrievanceCategory | 'all')}
            aria-label={t.allCategories}
            className="min-w-0 rounded-lg border border-[#E4E8ED] bg-white px-2 py-2 text-[11px] text-[#202938]"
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
            className="min-w-0 rounded-lg border border-[#E4E8ED] bg-white px-2 py-2 text-[11px] text-[#202938]"
          >
            <option value="all">{t.allStatuses}</option>
            <option value="open">{t.statuses.open}</option>
            <option value="clustered">{t.statuses.clustered}</option>
            <option value="dispatched">{t.statuses.dispatched}</option>
            <option value="resolved">{t.statuses.resolved}</option>
          </select>
          <div className="col-span-2 flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900">
            <span className="text-[11px] text-[#737D89]">
              {t.minSeverity} ≥ P{minSeverity}
            </span>
            <input
              type="range"
              min={1}
              max={5}
              value={minSeverity}
              onChange={(e) => onMinSeverity(Number(e.target.value))}
              className="h-1 flex-1 accent-[#0755B5]"
            />
          </div>
        </section>

        {/* Ranked Hotspots */}
        <section>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#737D89]">
            {t.priorityHotspots}
          </h2>
          {hotspots.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-[#737D89] dark:border-slate-700">
              {t.noHotspots}
            </p>
          ) : (
            <div className="space-y-2">
              {hotspots.map((hs) => (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => onFocusHotspot(hs)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-amber-500/60 border-[#E4E8ED] dark:bg-slate-900/70 dark:hover:border-amber-400/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-[#202938]">
                      {hs.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-500/30 dark:text-amber-300">
                      {hs.priorityScore}/100
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#737D89]">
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
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#737D89]">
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
                  className="cursor-pointer rounded-xl border border-[#E4E8ED] bg-white p-2.5 shadow-sm transition hover:border-[#0755B5]/35 hover:shadow"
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
                        <span className="font-mono text-[10px] text-[#94a3b8]">{g.ticketCode}</span>
                        {atRisk && (
                          <span className="rounded bg-rose-500/15 px-1 text-[9px] font-semibold text-rose-500">
                            SLA!
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 line-clamp-2 text-xs font-medium text-[#202938]">
                        {g.title}
                      </h3>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#737D89]">
                    <span>
                      {t.categories[g.category]} · {formatRelativeHours(g.createdAt, lang)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onUpvoteGrievance(g.id); }}
                        className="inline-flex items-center gap-0.5 rounded bg-[#F5F7FA] px-2 py-1 font-medium text-[#202938] ring-1 ring-[#E4E8ED] hover:bg-[#EAF4FF] hover:text-[#0755B5]"
                      >
                        <ThumbsUp className="h-2.5 w-2.5" />
                        {g.upvotes}
                      </button>
                      {g.status !== 'resolved' ? (
                        <>
                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex cursor-pointer items-center gap-0.5 rounded bg-[#EAF4FF] px-2 py-1 font-medium text-[#0755B5] hover:bg-[#dcebfb]"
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
                            className="rounded bg-[#138808]/10 px-2 py-1 font-medium text-[#42B86A] hover:bg-[#138808]/20"
                          >
                            {t.markResolved}
                          </button>
                        </>
                      ) : (
                        <span className="rounded bg-[#0b3c6d]/10 px-1.5 py-0.5 font-semibold text-[#0755B5]">
                          {t.statuses.resolved}
                        </span>
                      )}
                    </div>
                  </div>
                  {g.proofOfFix && (
                    <div className={`mt-2 rounded-lg border px-2 py-1.5 text-[10px] ${
                      g.proofOfFix.aiVerdict === 'verified' ? 'border-[#0b3c6d]/20 bg-[#0b3c6d]/5 text-[#0755B5]'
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
