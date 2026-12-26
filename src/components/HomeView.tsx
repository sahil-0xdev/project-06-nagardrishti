import { useState } from 'react';
import { ArrowRight, Building2, Clock3, FileSearch, MapPinned, MessageSquareWarning, Phone, Search, ShieldCheck } from 'lucide-react';
import { translations } from '../i18n/translations';
import type { ActiveView, CityDataset, Grievance, Language } from '../types/civic';

interface HomeViewProps {
  lang: Language;
  city: CityDataset;
  grievances: Grievance[];
  onNavigate: (view: ActiveView) => void;
  onOpenReport: () => void;
}

export function HomeView({ lang, city, grievances, onNavigate, onOpenReport }: HomeViewProps) {
  const t = translations[lang];
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<Grievance | null | 'notfound'>(null);
  const openCount = grievances.filter((g) => g.status !== 'resolved').length;
  const resolvedCount = grievances.filter((g) => g.status === 'resolved').length;
  const lookup = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const found = grievances.find((g) => g.ticketCode.toLowerCase() === q || g.title.toLowerCase().includes(q));
    setResult(found ?? 'notfound');
  };
  const quickServices = [
    { icon: MessageSquareWarning, title: lang === 'hi' ? 'सेवा के लिए आवेदन करें' : 'Apply for a Service', action: () => onOpenReport(), cta: 'APPLY' },
    { icon: FileSearch, title: lang === 'hi' ? 'आवेदन स्थिति देखें' : 'Check Application Status', action: () => onNavigate('analytics'), cta: 'VIEW' },
    { icon: MapPinned, title: lang === 'hi' ? 'शिकायत ट्रैक करें' : 'Track Application', action: () => onNavigate('map'), cta: 'TRACK' },
    { icon: ShieldCheck, title: lang === 'hi' ? 'फीडबैक/शिकायत दर्ज करें' : 'Register Feedback/Grievance', action: () => onOpenReport(), cta: 'REGISTER' },
    { icon: Building2, title: lang === 'hi' ? 'अन्य सेवाएं' : 'Miscellaneous Services', action: () => onNavigate('routing'), cta: 'OPEN' },
  ];

  const additional = [
    { title: t.categories.waste, desc: lang === 'hi' ? 'कचरा उठाव और सफाई शिकायत दर्ज करें।' : 'Report garbage pickup and sanitation issues.', view: 'map' as ActiveView },
    { title: t.categories.waterlogging, desc: lang === 'hi' ? 'जलभराव और निकासी समस्या रिपोर्ट करें।' : 'Report waterlogging and drainage overflow.', view: 'predictive' as ActiveView },
    { title: t.categories.pothole, desc: lang === 'hi' ? 'सड़क/गड्ढा मरम्मत अनुरोध भेजें।' : 'Submit road and pothole repair requests.', view: 'map' as ActiveView },
    { title: t.categories.streetlight, desc: lang === 'hi' ? 'स्ट्रीटलाइट खराबी की सूचना दें।' : 'Report non-working streetlights.', view: 'map' as ActiveView },
    { title: lang === 'hi' ? 'AI प्रूफ-ऑफ-फिक्स' : 'AI Proof of Fix', desc: lang === 'hi' ? 'पहले/बाद फोटो से मरम्मत सत्यापन।' : 'Verify repairs with before/after photo evidence.', view: 'analytics' as ActiveView },
    { title: lang === 'hi' ? 'ऑडिट लेजर' : 'Audit Ledger', desc: lang === 'hi' ? 'हर कार्रवाई का छेड़छाड़-रोधी रिकॉर्ड।' : 'Tamper-evident record of civic actions.', view: 'ledger' as ActiveView },
  ];

  return (
    <div className="h-full overflow-y-auto bg-[#F5F7FA]">
      {/* Hero */}
      <section className="bg-[#123B65] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-14">
          <div>
            <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-100 ring-1 ring-white/15">
              {lang === 'hi' ? 'उत्तर प्रदेश स्मार्ट सिटी मिशन' : 'Uttar Pradesh Smart City Mission'}
            </p>
            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              {lang === 'hi' ? 'नागरिक सेवाएं, तेज़ और पारदर्शी' : 'Citizen Services, Faster and Transparent'}
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
              {lang === 'hi'
                ? `${city.nameHi} के लिए एकीकृत नागरिक शिकायत, GIS निगरानी, AI सत्यापन और निवारक कार्रवाई प्लेटफ़ॉर्म।`
                : `A unified platform for ${city.name} to report issues, monitor GIS hotspots, verify fixes with AI, and act before problems escalate.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={onOpenReport} className="inline-flex items-center gap-2 rounded-lg bg-[#0755B5] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0a63d1]">
                {t.reportIssue} <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onNavigate('map')} className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
                {t.navMap}
              </button>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-blue-100">
              <div><span className="block text-2xl font-bold text-white">{openCount}</span>{lang === 'hi' ? 'सक्रिय शिकायतें' : 'Active complaints'}</div>
              <div><span className="block text-2xl font-bold text-white">{resolvedCount}</span>{lang === 'hi' ? 'हल की गई' : 'Resolved'}</div>
              <div><span className="block text-2xl font-bold text-white">4</span>{lang === 'hi' ? 'UP शहर' : 'UP cities'}</div>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: lang === 'hi' ? 'GIS निगरानी' : 'GIS Monitoring', value: lang === 'hi' ? 'लाइव' : 'Live', color: '#42B86A' },
                  { label: lang === 'hi' ? 'AI प्रूफ-ऑफ-फिक्स' : 'AI Proof-of-Fix', value: lang === 'hi' ? 'सक्रिय' : 'Active', color: '#E6B332' },
                  { label: lang === 'hi' ? 'भविष्यवाणी' : 'Predictive AI', value: '24-72h', color: '#5ea8ff' },
                  { label: lang === 'hi' ? 'ऑडिट लेजर' : 'Audit Ledger', value: 'SHA-256', color: '#E99A43' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-[#0c2d4d] p-4 ring-1 ring-white/10">
                    <div className="text-xs text-blue-200">{item.label}</div>
                    <div className="mt-2 text-lg font-bold" style={{ color: item.color }}>{item.value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl bg-[#0c2d4d] p-4 ring-1 ring-white/10">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-blue-100">{lang === 'hi' ? 'नागरिक सहायता हेल्पलाइन' : 'Citizen support helpline'}</span>
                  <span className="inline-flex items-center gap-2 font-semibold text-white"><Phone className="h-4 w-4 text-[#E6B332]" /> 1800-180-5678</span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-blue-200"><Clock3 className="h-3.5 w-3.5" />{lang === 'hi' ? 'सोम-शनि 09:00 - 18:00 | आपातकालीन: 24x7' : 'Mon-Sat 09:00 - 18:00 | Emergency: 24x7'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick services */}
      <section className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {quickServices.map((s) => {
            const Icon = s.icon;
            return (
              <button key={s.title} type="button" onClick={s.action} className="group rounded-2xl border border-[#E4E8ED] bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#E6B332] text-[#123B65] shadow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="mt-4 min-h-[40px] text-sm font-semibold leading-6 text-[#202938]">{s.title}</div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold tracking-wide text-[#0755B5]">{s.cta} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" /></div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Track application / status */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E4E8ED] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#202938]">{lang==='hi'?'आवेदन/शिकायत स्थिति जांचें':'Check Application Status'}</h2>
            <p className="mt-1 text-sm text-[#737D89]">{lang==='hi'?'टिकट कोड दर्ज करें (जैसे ND-LUC-1101)।':'Enter ticket code (e.g. ND-LUC-1101).'}</p>
            <div className="mt-4 flex gap-2">
              <input value={query} onChange={(e)=>setQuery(e.target.value)} onKeyDown={(e)=>e.key==='Enter'&&lookup()} placeholder={lang==='hi'?'टिकट कोड...':'Ticket code...'} className="min-w-0 flex-1 rounded-lg border border-[#E4E8ED] bg-[#F5F7FA] px-3 py-2.5 text-sm text-[#202938] outline-none focus:border-[#0755B5]" />
              <button type="button" onClick={lookup} className="inline-flex items-center gap-2 rounded-lg bg-[#0755B5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0a63d1]"><Search className="h-4 w-4" />{lang==='hi'?'खोजें':'Track'}</button>
            </div>
            {result === 'notfound' && <div className="mt-4 rounded-lg border border-[#fdebec] bg-[#fff8f8] p-3 text-sm text-[#DC5555]">{lang==='hi'?'कोई रिकॉर्ड नहीं मिला।':'No record found for this ticket.'}</div>}
            {result && result !== 'notfound' && (
              <div className="mt-4 rounded-xl border border-[#E4E8ED] bg-[#F5F7FA] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-xs font-semibold text-[#0755B5]">{result.ticketCode}</div>
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${result.status==='resolved'?'bg-[#eaf7ef] text-[#2f8f57]':result.status==='open'?'bg-[#fdebec] text-[#DC5555]':'bg-[#fff4e5] text-[#c97a1a]'}`}>{t.statuses[result.status]}</span>
                </div>
                <div className="mt-2 text-sm font-semibold text-[#202938]">{result.title}</div>
                <div className="mt-1 text-xs text-[#737D89]">{t.categories[result.category]} · {result.locationHint}</div>
                <button type="button" onClick={()=>onNavigate('map')} className="mt-3 text-sm font-semibold text-[#0755B5] hover:underline">{lang==='hi'?'मानचित्र पर देखें →':'View on map →'}</button>
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-[#E4E8ED] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#202938]">{lang==='hi'?'नागरिक सहायता':'Citizen Assistance'}</h2>
            <p className="mt-1 text-sm text-[#737D89]">{lang==='hi'?'शिकायत दर्ज करें, ट्रैक करें, या फीडबैक दें।':'Report an issue, track status, or share feedback.'}</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-4 ring-1 ring-[#E4E8ED]"><div><div className="text-sm font-medium text-[#202938]">{lang==='hi'?'हेल्पलाइन':'Helpline'}</div><div className="text-xs text-[#737D89]">{lang==='hi'?'सोम-शनि 09:00-18:00':'Mon-Sat 09:00-18:00'}</div></div><div className="font-semibold text-[#0755B5]">1800-180-5678</div></div>
              <div className="flex items-center justify-between rounded-xl bg-[#F5F7FA] p-4 ring-1 ring-[#E4E8ED]"><div><div className="text-sm font-medium text-[#202938]">{lang==='hi'?'ईमेल':'Email'}</div><div className="text-xs text-[#737D89]">{lang==='hi'?'नागरिक सेवा सहायता':'Citizen service support'}</div></div><div className="font-semibold text-[#0755B5]">support@nagardrishti.up.gov.in</div></div>
              <button type="button" onClick={onOpenReport} className="inline-flex items-center gap-2 rounded-lg bg-[#E6B332] px-4 py-2.5 text-sm font-semibold text-[#202938] hover:bg-[#f0c24a]">{lang==='hi'?'नई शिकायत दर्ज करें':'Register New Grievance'} <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      </section>

      {/* Additional services */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#202938]">{lang === 'hi' ? 'अतिरिक्त सेवाएं' : 'Additional Services'}</h2>
            <p className="mt-1 text-sm text-[#737D89]">{lang === 'hi' ? 'नागरिक बुनियादी ढांचे की निगरानी और कार्रवाई के लिए सभी उपकरण।' : 'All tools for civic infrastructure monitoring and action.'}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {additional.map((s) => (
            <button key={s.title} type="button" onClick={() => onNavigate(s.view)} className="rounded-2xl border border-[#E4E8ED] bg-white p-5 text-left shadow-sm transition hover:border-[#0755B5]/30 hover:shadow-md">
              <div className="text-base font-semibold text-[#202938]">{s.title}</div>
              <p className="mt-2 text-sm leading-6 text-[#737D89]">{s.desc}</p>
              <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#0755B5]">{lang === 'hi' ? 'खोलें' : 'Open'} <ArrowRight className="h-4 w-4" /></div>
            </button>
          ))}
        </div>
      </section>

      <footer className="border-t border-[#E4E8ED] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-sm text-[#737D89] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} {t.appName} — {lang === 'hi' ? 'नागरिक सेवा पोर्टल' : 'Citizen Services Portal'}</span>
          <span>{lang === 'hi' ? 'डेटा: स्थानीय डेमो / आपके द्वारा दर्ज रिकॉर्ड' : 'Data: local demo / records you create'}</span>
        </div>
      </footer>
    </div>
  );
}
