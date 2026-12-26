import { Activity, AlertTriangle, Bot, CheckCircle2, Clock3, MessageSquare, Search, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_COLORS, translations } from '../i18n/translations';
import type { CityDataset, CityOptimizationSummary, Grievance, GrievanceCategory, Language } from '../types/civic';

interface AnalyticsViewProps {
  city: CityDataset;
  lang: Language;
  darkMode: boolean;
  grievances: Grievance[];
  optimization: CityOptimizationSummary;
  onFocusGrievance?: (g: Grievance) => void;
}

const STATUS_COLORS: Record<string, string> = { open: '#DC5555', clustered: '#0755B5', dispatched: '#E99A43', resolved: '#42B86A' };

export function AnalyticsView({ city, lang, darkMode: _darkMode, grievances, optimization, onFocusGrievance }: AnalyticsViewProps) {
  const t = translations[lang];
  const axis = '#737D89';
  const grid = '#E4E8ED';
  const tooltipStyle = { backgroundColor: '#FFFFFF', borderColor: '#E4E8ED', borderRadius: '10px', fontSize: '12px', color: '#202938' };

  const total = grievances.length;
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<Grievance['status'] | 'all'>('all');
  const resolved = grievances.filter((g) => g.status === 'resolved').length;
  const open = grievances.filter((g) => g.status === 'open').length;
  const inProgress = grievances.filter((g) => g.status === 'clustered' || g.status === 'dispatched').length;
  const escalated = grievances.filter((g) => g.severity >= 4 && g.status !== 'resolved').length;
  const resolvedToday = grievances.filter((g) => g.status === 'resolved' && new Date(g.resolvedAt ?? g.createdAt).toDateString() === new Date().toDateString()).length;
  const aiTriaged = grievances.filter((g) => Boolean(g.aiSource)).length;
  const avgResponseHrs = grievances.length
    ? (grievances.reduce((a, g) => a + Math.max(1, Math.min(g.slaHours, 24)), 0) / grievances.length).toFixed(1)
    : '0';

  const recent = [...grievances]
    .filter((g) => (statusFilter === 'all' || g.status === statusFilter)
      && `${g.title} ${g.ticketCode} ${g.reporterName}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 8);

  // Department performance (mapped from categories)
  const depts = ([
    { name: lang === 'hi' ? 'स्वच्छता विभाग' : 'Sanitation / Waste', cats: ['waste'] as GrievanceCategory[] },
    { name: lang === 'hi' ? 'जल निकासी' : 'Drainage & Waterlogging', cats: ['drainage', 'waterlogging'] as GrievanceCategory[] },
    { name: lang === 'hi' ? 'सड़क एवं लोक निर्माण' : 'Roads & Public Works', cats: ['pothole'] as GrievanceCategory[] },
    { name: lang === 'hi' ? 'विद्युत/स्ट्रीटलाइट' : 'Street Lighting', cats: ['streetlight'] as GrievanceCategory[] },
    { name: lang === 'hi' ? 'पर्यावरण' : 'Environment', cats: ['air_dust'] as GrievanceCategory[] },
  ]).map((d) => {
    const items = grievances.filter((g) => d.cats.includes(g.category));
    const done = items.filter((g) => g.status === 'resolved').length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    const avg = items.length ? (items.reduce((a, g) => a + g.slaHours, 0) / items.length).toFixed(0) : '0';
    return { ...d, total: items.length, pct, avg };
  });

  // Category chart
  const catCounts = new Map<GrievanceCategory, number>();
  for (const g of grievances) catCounts.set(g.category, (catCounts.get(g.category) ?? 0) + 1);
  const categoryData = [...catCounts.entries()].map(([cat, count]) => ({ name: t.categories[cat], count, fill: CATEGORY_COLORS[cat] }));

  const [rangeDays, setRangeDays] = useState<7|14|30>(7);
  // Trend (from recorded grievance timestamps)
  const dayBuckets: { name: string; Reports: number }[] = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
    const next = new Date(d); next.setDate(next.getDate()+1);
    const inDay = grievances.filter((g) => { const tms = +new Date(g.createdAt); return tms >= +d && tms < +next; });
    dayBuckets.push({
      name: d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: '2-digit', month: 'short' }),
      Reports: inDay.length,
    });
  }

  const statusBadge = (status: Grievance['status']) => {
    const label = t.statuses[status];
    const style: Record<string, string> = { resolved: 'bg-[#eaf7ef] text-[#2f8f57]', dispatched: 'bg-[#fff4e5] text-[#c97a1a]', clustered: 'bg-[#eaf2ff] text-[#0755B5]', open: 'bg-[#fdebec] text-[#c63f3f]' };
    return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style[status]}`}>{label}</span>;
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 bg-[#F5F7FA] p-4 lg:p-6">
      <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#202938]">{lang === 'hi' ? 'नागरिक सेवा डैशबोर्ड' : 'Citizen Services Dashboard'}</h2>
            <p className="mt-1 text-sm text-[#737D89]">{lang === 'hi' ? `${city.nameHi} — इस डिवाइस पर संग्रहीत शिकायतों का डेमो विश्लेषण` : `${city.name} — dashboard for reports stored on this device`}</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#737D89]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4FF] px-3 py-1 font-semibold text-[#0755B5]"><span className="h-2 w-2 rounded-full bg-[#0755B5]" />{lang === 'hi' ? 'स्थानीय डेमो डेटा' : 'Local demo data'}</span>
            <span>{lang === 'hi' ? 'ब्राउज़र समय:' : 'Browser time:'} {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
        <div className="mt-5 h-px bg-[#E4E8ED]" />
        {/* KPI cards */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-[#E4E8ED] border-l-4 border-l-[#42B86A] bg-white p-4">
            <div className="flex items-start justify-between"><div className="text-sm font-medium text-[#737D89]">{lang === 'hi' ? 'आज हल की गई शिकायतें' : 'Queries Resolved Today'}</div><div className="rounded-lg bg-[#eaf7ef] p-2 text-[#42B86A]"><CheckCircle2 className="h-4 w-4" /></div></div>
            <div className="mt-3 text-3xl font-bold text-[#202938]">{resolvedToday}</div>
            <div className="mt-2 text-xs font-medium text-[#42B86A]">{total ? Math.round((resolved/Math.max(1,total))*100) : 0}% {lang === 'hi' ? 'कुल समाधान दर · आज का अलग रिकॉर्ड उपलब्ध नहीं' : 'overall resolution · no daily history stored'}</div>
          </div>
          <div className="rounded-xl border border-[#E4E8ED] border-l-4 border-l-[#0755B5] bg-white p-4">
            <div className="flex items-start justify-between"><div className="text-sm font-medium text-[#737D89]">{lang === 'hi' ? 'सक्रिय शिकायतें' : 'Active Queries'}</div><div className="rounded-lg bg-[#eaf2ff] p-2 text-[#0755B5]"><MessageSquare className="h-4 w-4" /></div></div>
            <div className="mt-3 text-3xl font-bold text-[#202938]">{open + inProgress}</div>
            <div className="mt-2 text-xs font-medium text-[#0755B5]">{lang === 'hi' ? 'दर्ज SLA लक्ष्य का औसत' : 'Avg recorded SLA target'}: {avgResponseHrs} hrs</div>
          </div>
          <div className="rounded-xl border border-[#E4E8ED] border-l-4 border-l-[#E99A43] bg-white p-4">
            <div className="flex items-start justify-between"><div className="text-sm font-medium text-[#737D89]">{lang === 'hi' ? 'अनसुलझी उच्च प्राथमिकता' : 'Unresolved high priority'}</div><div className="rounded-lg bg-[#fff4e5] p-2 text-[#E99A43]"><AlertTriangle className="h-4 w-4" /></div></div>
            <div className="mt-3 text-3xl font-bold text-[#202938]">{escalated}</div>
            <div className="mt-2 text-xs font-medium text-[#E99A43]">{lang === 'hi' ? 'ध्यान आवश्यक' : 'Requires attention'}</div>
          </div>
          <div className="rounded-xl border border-[#E4E8ED] border-l-4 border-l-[#7c5ce6] bg-white p-4">
            <div className="flex items-start justify-between"><div className="text-sm font-medium text-[#737D89]">{lang === 'hi' ? 'संतुष्टि दर' : 'Satisfaction Rate'}</div><div className="rounded-lg bg-[#f2efff] p-2 text-[#7c5ce6]"><ThumbsUp className="h-4 w-4" /></div></div>
            <div className="mt-3 text-3xl font-bold text-[#202938]">—</div>
            <div className="mt-2 text-xs font-medium text-[#7c5ce6]">{lang === 'hi' ? 'फीडबैक रेटिंग डेटा उपलब्ध नहीं' : 'No citizen rating data collected'}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {/* Recent citizen queries */}
        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'हाल की नागरिक शिकायतें' : 'Recent Citizen Queries'}</h3>
              <p className="text-xs text-[#737D89]">{lang === 'hi' ? 'डिवाइस पर सहेजे गए हाल के रिकॉर्ड' : 'Recent records saved on this device'}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#737D89]"><span className="h-1.5 w-1.5 rounded-full bg-[#737D89]" />{lang === 'hi' ? 'स्थानीय' : 'Local'}</span>
          </div>
          <div className="mt-4 divide-y divide-[#E4E8ED]">
            {recent.length === 0 && <p className="py-8 text-center text-sm text-[#737D89]">{lang === 'hi' ? 'इस फ़िल्टर से कोई रिकॉर्ड नहीं मिला।' : 'No reports match these filters.'}</p>}
            {recent.map((g) => (
              <div key={g.id} className="flex items-start gap-3 py-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: STATUS_COLORS[g.status] }} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium text-[#202938]">{g.title}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${g.severity >= 4 ? 'bg-[#fdebec] text-[#DC5555]' : g.severity >= 3 ? 'bg-[#fff4e5] text-[#E99A43]' : 'bg-[#f3f4f6] text-[#737D89]'}`}>
                      {g.severity >= 4 ? (lang === 'hi' ? 'उच्च प्राथमिकता' : 'High Priority') : (lang === 'hi' ? 'सामान्य' : 'Normal')}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#737D89]">
                    <span className="font-mono">{g.ticketCode}</span>
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{new Date(g.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}</span>
                    <span>{t.categories[g.category]}</span>
                  </div>
                </div>
                <div className="shrink-0">{statusBadge(g.status)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Department performance */}
        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
          <div>
            <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'विभाग प्रदर्शन' : 'Department Performance'}</h3>
            <p className="text-xs text-[#737D89]">{lang === 'hi' ? 'श्रेणी/विभाग अनुसार समाधान' : 'Resolution by responsible department'}</p>
          </div>
          <div className="mt-5 space-y-4">
            {depts.map((d) => (
              <div key={d.name}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-[#202938]">{d.name}</span>
                  <span className="text-xs text-[#737D89]">{d.total} {lang === 'hi' ? 'शिकायतें' : 'queries'} · {d.avg}h SLA</span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#edf1f5]">
                    <div className="h-full rounded-full bg-[#42B86A]" style={{ width: `${d.pct}%` }} />
                  </div>
                  <span className="w-10 text-right text-xs font-semibold text-[#202938]">{d.pct}%</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-xl border border-[#cfe3fb] bg-[#EAF4FF] p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-white p-2 text-[#0755B5] shadow-sm"><Bot className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#202938]">{lang === 'hi' ? 'AI सहायक स्थिति' : 'AI Assistant Status'}</div>
                  <div className="text-2xl font-bold text-[#0755B5]">{total ? Math.round((aiTriaged / total) * 100) : 0}%</div>
                </div>
                <p className="mt-1 text-xs leading-5 text-[#5f6f82]">
                  {lang === 'hi'
                    ? `${aiTriaged} में से ${total} रिकॉर्ड में ट्रायेज स्रोत दर्ज है। फोटो सत्यापन अपलोड के बाद अलग से उपलब्ध है।`
                    : `${aiTriaged} of ${total} records include a triage source. Proof-of-fix checks run only after photo upload.`}
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                  <div className="h-full rounded-full bg-[#0755B5]" style={{ width: `${total ? Math.round((aiTriaged / total) * 100) : 0}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'दर्ज शिकायतें' : 'Reports Recorded'}</h3>
              <p className="text-xs text-[#737D89]">{lang === 'hi' ? `पिछले ${rangeDays} दिन · स्थानीय रिकॉर्ड` : `Last ${rangeDays} days · local records only`}</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-[#E4E8ED] bg-[#F5F7FA] p-1">
              {([7,14,30] as const).map((d) => (
                <button key={d} type="button" onClick={()=>setRangeDays(d)} className={`rounded-md px-2.5 py-1 text-xs font-medium ${rangeDays===d?'bg-white text-[#0755B5] shadow-sm ring-1 ring-[#E4E8ED]':'text-[#737D89]'}`}>{d}d</button>
              ))}
            </div>
          </div>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dayBuckets} margin={{ left: 0, right: 8, top: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: axis }} />
                <YAxis tick={{ fontSize: 11, fill: axis }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="Reports" name={lang === 'hi' ? 'दर्ज शिकायतें' : 'Reports'} stroke="#0755B5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'श्रेणी अनुसार शिकायतें' : 'Complaints by Category'}</h3>
          <p className="text-xs text-[#737D89]">{lang === 'hi' ? 'वर्तमान शहर' : 'Current city'}</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 10, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={grid} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: axis }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: axis }} width={90} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>{categoryData.map((e, i) => <Cell key={i} fill={e.fill} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom: recent complaints table + category bars */}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'हाल की शिकायतें' : 'Recent Complaints'}</h3>
              <p className="text-xs text-[#737D89]">{lang === 'hi' ? 'पंक्ति चुनकर GIS में स्थान खोलें' : 'Select a row to locate it in GIS'}</p>
            </div>
            <span className="text-xs text-[#737D89]">{recent.length} {lang === 'hi' ? 'रिकॉर्ड' : 'records'}</span>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#E4E8ED] bg-[#F5F7FA] px-3 text-sm text-[#737D89]">
              <Search className="h-4 w-4 shrink-0" />
              <input aria-label={lang === 'hi' ? 'शिकायत खोजें' : 'Search complaints'} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={lang === 'hi' ? 'टिकट, शीर्षक या नागरिक खोजें' : 'Search ticket, title or citizen'} className="min-w-0 flex-1 bg-transparent py-2 text-[#202938] outline-none placeholder:text-[#737D89]" />
            </label>
            <select aria-label={lang === 'hi' ? 'स्थिति फ़िल्टर' : 'Filter by status'} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as Grievance['status'] | 'all')} className="rounded-lg border border-[#E4E8ED] bg-white px-3 py-2 text-sm text-[#202938] outline-none focus:border-[#0755B5]">
              <option value="all">{lang === 'hi' ? 'सभी स्थितियां' : 'All statuses'}</option>
              {(['open', 'clustered', 'dispatched', 'resolved'] as const).map((status) => <option key={status} value={status}>{t.statuses[status]}</option>)}
            </select>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E8ED] text-[11px] uppercase tracking-wide text-[#737D89]">
                  <th className="py-2 pr-3 font-semibold">{lang === 'hi' ? 'दिनांक/समय' : 'Date & Time'}</th>
                  <th className="py-2 pr-3 font-semibold">{lang === 'hi' ? 'नागरिक' : 'Citizen'}</th>
                  <th className="py-2 pr-3 font-semibold">{lang === 'hi' ? 'श्रेणी' : 'Category'}</th>
                  <th className="py-2 pr-3 font-semibold">{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                  <th className="py-2 font-semibold">{lang === 'hi' ? 'टिकट' : 'Ticket'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E8ED]">
                {recent.map((g) => (
                  <tr key={g.id} className="hover:bg-[#F5F7FA] cursor-pointer" onClick={() => onFocusGrievance?.(g)}>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-xs text-[#737D89]">{new Date(g.createdAt).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}</td>
                    <td className="py-2.5 pr-3 text-xs font-medium text-[#202938]">{g.reporterName}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#202938]">{t.categories[g.category]}</td>
                    <td className="py-2.5 pr-3">{statusBadge(g.status)}</td>
                    <td className="py-2.5 font-mono text-[11px] text-[#737D89]">{g.ticketCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E8ED] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#202938]">{lang === 'hi' ? 'श्रेणी में शिकायतें' : 'Complaints in Category'}</h3>
              <p className="text-xs text-[#737D89]">{lang === 'hi' ? 'कुल शिकायतों का हिस्सा' : 'Share of total complaints'}</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative h-14 w-14">
                <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#E4E8ED" strokeWidth="3.5" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#42B86A" strokeWidth="3.5" strokeDasharray={`${total ? Math.round((resolved/Math.max(1,total))*100) : 0}, 100`} />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#202938]">{total ? Math.round((resolved/Math.max(1,total))*100) : 0}%</div>
              </div>
              <div className="text-[11px] text-[#737D89]"><div className="font-semibold text-[#202938]">{lang === 'hi' ? 'सेवा स्तर' : 'Service level'}</div><div>{resolved}/{total} {lang === 'hi' ? 'हल' : 'resolved'}</div></div>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            {categoryData.map((c) => {
              const pct = total ? Math.round((c.count / total) * 100) : 0;
              return (
                <div key={c.name}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#202938]">{c.name}</span>
                    <span className="text-xs font-semibold text-[#737D89]">{pct}% <span className="font-normal">({c.count})</span></span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#edf1f5]">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: c.fill }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Route impact small strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E4E8ED] bg-white p-4 shadow-sm"><div className="flex items-center gap-2 text-sm text-[#737D89]"><Activity className="h-4 w-4 text-[#0755B5]" />{lang === 'hi' ? 'रूट दूरी बचत' : 'Route distance saved'}</div><div className="mt-2 text-2xl font-bold text-[#202938]">{optimization.totalSavedKm} km</div></div>
        <div className="rounded-xl border border-[#E4E8ED] bg-white p-4 shadow-sm"><div className="flex items-center gap-2 text-sm text-[#737D89]"><Activity className="h-4 w-4 text-[#42B86A]" />{lang === 'hi' ? 'CO₂ बचत' : 'CO₂ saved'}</div><div className="mt-2 text-2xl font-bold text-[#202938]">{optimization.totalCo2SavedKg} kg</div></div>
        <div className="rounded-xl border border-[#E4E8ED] bg-white p-4 shadow-sm"><div className="flex items-center gap-2 text-sm text-[#737D89]"><Activity className="h-4 w-4 text-[#E99A43]" />{lang === 'hi' ? 'ईंधन बचत' : 'Fuel saved'}</div><div className="mt-2 text-2xl font-bold text-[#202938]">₹{optimization.totalFuelSavedInr}</div></div>
      </div>
    </div>
  );
}
