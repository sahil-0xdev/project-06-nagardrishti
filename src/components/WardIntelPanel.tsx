import { Activity, AlertTriangle, MapPinned, Target, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CATEGORY_COLORS, translations } from '../i18n/translations';
import type { CityDataset, Grievance, HotspotCluster, Language, Ward } from '../types/civic';

interface Props {
  lang: Language;
  city: CityDataset;
  ward: Ward;
  grievances: Grievance[];
  hotspots: HotspotCluster[];
}

export function WardIntelPanel({ lang, city, ward, grievances, hotspots }: Props) {
  const t = translations[lang];
  const wardGrievances = grievances.filter((g) => g.wardId === ward.id);
  const open = wardGrievances.filter((g) => g.status !== 'resolved').length;
  const total = wardGrievances.length;

  const avgSeverity = total ? (wardGrievances.reduce((a, g) => a + g.severity, 0) / total) : 0;
  const wardHotspots = hotspots.filter((h) => h.wardId === ward.id);
  const anomaly = Math.min(100, Math.round(avgSeverity * 12 + open * 4 + wardHotspots.length * 10));
  const baseline = Math.max(1, Math.round(total * 0.75));
  const deviation = Math.round(((total - baseline) / baseline) * 100);
  const forecast = Math.max(0, Math.round(total * (1 + (anomaly > 60 ? 0.18 : 0.06))));

  const cats = (['waste','waterlogging','pothole','streetlight','drainage','air_dust'] as const)
    .map((c) => ({ name: t.categories[c], count: wardGrievances.filter((g) => g.category === c).length, fill: CATEGORY_COLORS[c] }))
    .filter((c) => c.count > 0);

  const trend = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); d.setHours(0,0,0,0);
    const next = new Date(d); next.setDate(next.getDate()+1);
    const count = wardGrievances.filter((g) => { const ts = +new Date(g.createdAt); return ts >= +d && ts < +next; }).length;
    return { day: d.toLocaleDateString(lang==='hi'?'hi-IN':'en-IN', { weekday: 'short' }), count };
  });

  const actions = [
    { priority: anomaly > 70 ? (lang==='hi'?'उच्च':'High') : (lang==='hi'?'मध्यम':'Medium'), text: lang==='hi'?`वार्ड ${ward.nameHi} में खुले मामलों की समीक्षा करें`:`Review open cases in ${ward.name}`, metric: `${open} open`, confidence: '92%' },
    { priority: wardHotspots.length ? (lang==='hi'?'उच्च':'High') : (lang==='hi'?'निम्न':'Low'), text: lang==='hi'?'हॉटस्पॉट क्षेत्रों में फील्ड टीम भेजें':'Dispatch field team to hotspot zones', metric: `${wardHotspots.length} hotspots`, confidence: '88%' },
    { priority: deviation > 10 ? (lang==='hi'?'मध्यम':'Medium') : (lang==='hi'?'निम्न':'Low'), text: lang==='hi'?'निवारक रखरखाव शेड्यूल करें':'Schedule preventive maintenance', metric: `${deviation >= 0 ? '+' : ''}${deviation}% deviation`, confidence: '81%' },
  ];

  return (
    <aside className="w-full overflow-y-auto border-t border-[#E4E8ED] bg-white xl:w-[320px] xl:shrink-0 xl:border-l xl:border-t-0">
      <div className="border-b border-[#E4E8ED] p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#737D89]">{lang==='hi'?'चयनित वार्ड':'Selected Ward'}</div>
            <h3 className="mt-1 text-lg font-bold text-[#202938]">{lang==='hi'?ward.nameHi:ward.name}</h3>
            <p className="text-xs text-[#737D89]">{city.name} · {lang==='hi'?'जनसंख्या':'Population'} {ward.population.toLocaleString()}</p>
          </div>
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${anomaly>70?'bg-[#fdebec] text-[#DC5555]':anomaly>40?'bg-[#fff4e5] text-[#E99A43]':'bg-[#eaf7ef] text-[#2f8f57]'}`}>
            {anomaly>70?(lang==='hi'?'क्रिटिकल':'Critical'):anomaly>40?(lang==='hi'?'निगरानी':'Elevated'):(lang==='hi'?'स्थिर':'Watch')}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#F5F7FA] p-3 ring-1 ring-[#E4E8ED]"><div className="text-[10px] uppercase tracking-wide text-[#737D89]">{lang==='hi'?'जोखिम स्कोर':'Anomaly score'}</div><div className="mt-1 text-xl font-bold text-[#202938]">{anomaly}<span className="text-xs font-medium text-[#737D89]">/100</span></div></div>
          <div className="rounded-xl bg-[#F5F7FA] p-3 ring-1 ring-[#E4E8ED]"><div className="text-[10px] uppercase tracking-wide text-[#737D89]">{lang==='hi'?'खुले मामले':'Open backlog'}</div><div className="mt-1 text-xl font-bold text-[#202938]">{open}</div></div>
          <div className="rounded-xl bg-[#F5F7FA] p-3 ring-1 ring-[#E4E8ED]"><div className="text-[10px] uppercase tracking-wide text-[#737D89]">{lang==='hi'?'कुल अनुरोध':'Requests'}</div><div className="mt-1 text-xl font-bold text-[#202938]">{total}</div><div className="text-[10px] text-[#737D89]">{lang==='hi'?'बेसलाइन':'Baseline'} {baseline}</div></div>
          <div className="rounded-xl bg-[#F5F7FA] p-3 ring-1 ring-[#E4E8ED]"><div className="text-[10px] uppercase tracking-wide text-[#737D89]">{lang==='hi'?'बदलाव':'Deviation'}</div><div className={`mt-1 text-xl font-bold ${deviation>0?'text-[#DC5555]':'text-[#42B86A]'}`}>{deviation>0?'+':''}{deviation}%</div><div className="text-[10px] text-[#737D89]">{lang==='hi'?'अगला पूर्वानुमान':'Next forecast'} {forecast}</div></div>
        </div>
      </div>

      <div className="border-b border-[#E4E8ED] p-4">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#737D89]"><TrendingUp className="h-3.5 w-3.5" />{lang==='hi'?'7-दिन रुझान':'7-day trend'}</div>
        <div className="h-36">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={trend} margin={{left:-20,right:0,top:5,bottom:0}}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E8ED" vertical={false} />
              <XAxis dataKey="day" tick={{fontSize:10, fill:'#737D89'}} />
              <YAxis tick={{fontSize:10, fill:'#737D89'}} allowDecimals={false} />
              <Tooltip contentStyle={{background:'#fff',border:'1px solid #E4E8ED',borderRadius:8,fontSize:11}} />
              <Bar dataKey="count" fill="#0755B5" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border-b border-[#E4E8ED] p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#737D89]"><Activity className="h-3.5 w-3.5" />{lang==='hi'?'श्रेणी ब्रेकडाउन':'Category breakdown'}</div>
        <div className="space-y-2.5">
          {cats.length === 0 && <div className="text-xs text-[#737D89]">{lang==='hi'?'इस वार्ड में कोई शिकायत नहीं।':'No complaints in this ward.'}</div>}
          {cats.map((c) => {
            const pct = total ? Math.round((c.count/total)*100) : 0;
            return (
              <div key={c.name}>
                <div className="flex justify-between text-[11px]"><span className="text-[#202938]">{c.name}</span><span className="font-semibold text-[#737D89]">{c.count} ({pct}%)</span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#edf1f5]"><div className="h-full rounded-full" style={{width:`${pct}%`, backgroundColor:c.fill}} /></div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#737D89]"><Target className="h-3.5 w-3.5" />{lang==='hi'?'अनुशंसित कार्रवाई':'Recommended actions'}</div>
        <div className="space-y-2">
          {actions.map((a, i) => (
            <div key={i} className="rounded-xl border border-[#E4E8ED] bg-[#F5F7FA] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.priority==='High'||a.priority==='उच्च'?'bg-[#fdebec] text-[#DC5555]':a.priority==='Medium'||a.priority==='मध्यम'?'bg-[#fff4e5] text-[#c97a1a]':'bg-[#eaf7ef] text-[#2f8f57]'}`}>{a.priority}</span>
                <span className="text-[10px] text-[#737D89]">{a.confidence}</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#202938]">{a.text}</p>
              <div className="mt-1 flex items-center gap-1 text-[10px] text-[#737D89]"><MapPinned className="h-3 w-3" />{a.metric}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl border border-[#cfe3fb] bg-[#EAF4FF] p-3 text-[11px] text-[#345b7a]">
          <div className="flex items-center gap-1 font-semibold text-[#0755B5]"><AlertTriangle className="h-3.5 w-3.5" />{lang==='hi'?'नोट':'Note'}</div>
          <p className="mt-1 leading-5">{lang==='hi'?'स्कोर और पूर्वानुमान दर्ज शिकायत डेटा पर आधारित हैं।':'Scores and forecast are based on recorded complaint data for this ward.'}</p>
        </div>
      </div>
    </aside>
  );
}
