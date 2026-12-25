import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CATEGORY_COLORS, translations } from '../i18n/translations';
import type {
  CityDataset,
  CityOptimizationSummary,
  Grievance,
  GrievanceCategory,
  Language,
} from '../types/civic';

interface AnalyticsViewProps {
  city: CityDataset;
  lang: Language;
  darkMode: boolean;
  grievances: Grievance[];
  optimization: CityOptimizationSummary;
}

export function AnalyticsView({
  city,
  lang,
  darkMode,
  grievances,
  optimization,
}: AnalyticsViewProps) {
  const t = translations[lang];
  const axisColor = darkMode ? '#94a3b8' : '#475569';
  const gridColor = darkMode ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    borderColor: darkMode ? '#334155' : '#cbd5e1',
    borderRadius: '10px',
    fontSize: '12px',
    color: darkMode ? '#f1f5f9' : '#0f172a',
  };

  // Category distribution
  const catCounts = new Map<GrievanceCategory, number>();
  for (const g of grievances) {
    catCounts.set(g.category, (catCounts.get(g.category) ?? 0) + 1);
  }
  const categoryData = [...catCounts.entries()].map(([cat, count]) => ({
    name: t.categories[cat],
    value: count,
    color: CATEGORY_COLORS[cat],
  }));

  // Ward load breakdown
  const wardData = city.wards.map((w) => {
    const inWard = grievances.filter((g) => g.wardId === w.id);
    return {
      ward: lang === 'hi' ? w.nameHi : w.name,
      open: inWard.filter((g) => g.status !== 'resolved').length,
      resolved: inWard.filter((g) => g.status === 'resolved').length,
    };
  });

  // 7-day SLA adherence trend anchored to current city's live resolved ratio
  const resolvedRatio =
    grievances.length > 0
      ? grievances.filter((g) => g.status === 'resolved').length / grievances.length
      : 0.5;
  const basePct = Math.round(74 + resolvedRatio * 18);
  const slaTrendData = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => ({
    day,
    sla: Math.min(98, Math.max(62, basePct - 5 + ((idx * 3) % 9) + (idx > 4 ? 3 : 0))),
    target: 88,
  }));

  // Naive vs 2-opt route chart
  const routeChartData = optimization.routes.map((r) => ({
    truck: r.truck.callsign,
    baseline: r.baselineDistanceKm,
    optimized: r.optimizedDistanceKm,
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 lg:p-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900/70">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.analyticsTitle}</h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {city.name} ({city.division}) — {city.populationLakhs}L citizens · {t.analyticsSubtitle}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Category Pie */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t.byCategory}
          </h3>
          <div className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={84}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ward Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{t.byWard}</h3>
          <div className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wardData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="ward" tick={{ fill: axisColor, fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fill: axisColor, fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="open" name="Open / Active" fill="#f59e0b" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Naive vs 2-opt Comparison */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t.routeComparison}
          </h3>
          <div className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={routeChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="truck" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis tick={{ fill: axisColor, fontSize: 11 }} unit=" km" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="baseline" name={t.baselineDist} fill="#64748b" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                <Bar
                  dataKey="optimized"
                  name={t.optimizedDist}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7-day SLA Trend */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/70">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">{t.slaTrend}</h3>
          <div className="h-56 min-w-0 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={slaTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                <XAxis dataKey="day" tick={{ fill: axisColor, fontSize: 11 }} />
                <YAxis domain={[50, 100]} tick={{ fill: axisColor, fontSize: 11 }} unit="%" />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="sla"
                  name="SLA Adherence %"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#38bdf8' }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Municipal Target"
                  stroke="#10b981"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
