import {
  BarChart3,
  Globe,
  Home,
  Map as MapIcon,
  Moon,
  Plus,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CITY_ORDER, UP_CITIES } from '../data/upCities';
import { translations } from '../i18n/translations';
import type { ActiveView, CityId, Language } from '../types/civic';

interface HeaderProps {
  cityId: CityId;
  onCityChange: (city: CityId) => void;
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  lang: Language;
  onToggleLang: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
  ledgerValid: boolean;
}

export function Header({
  cityId,
  onCityChange,
  activeView,
  onViewChange,
  lang,
  onToggleLang,
  darkMode,
  onToggleTheme,
  onOpenReport,
  onOpenSettings,
  ledgerValid,
}: HeaderProps) {
  const t = translations[lang];

  const navItems: { id: ActiveView; label: string; icon: typeof MapIcon; alert?: boolean }[] = [
    { id: 'home', label: t.navHome, icon: Home },
    { id: 'map', label: t.navMap, icon: MapIcon },
    { id: 'predictive', label: t.navPredictive, icon: Sparkles },
    { id: 'routing', label: t.navRouting, icon: Route },
    { id: 'analytics', label: t.navAnalytics, icon: BarChart3 },
    { id: 'ledger', label: t.navLedger, icon: ShieldCheck, alert: !ledgerValid },
  ];

  const now = new Date();
  const dateStr = now.toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <>
      <div className="hidden items-center justify-between bg-[#202938] px-4 py-1.5 text-[11px] text-slate-200 sm:flex">
        <div className="flex items-center gap-4">
          <span>Citizen Support: <span className="font-semibold text-white">1800-180-5678</span></span>
          <span className="hidden text-slate-400 md:inline">|</span>
          <span className="hidden md:inline">support@nagardrishti.up.gov.in</span>
        </div>
        <div className="text-slate-300">{dateStr}</div>
      </div>
      <div className="h-1 w-full bg-gradient-to-r from-[#E6B332] via-white to-[#42B86A]" />
      <header className="sticky top-0 z-30 border-b border-[#0c2d4d] bg-[#123B65] text-white shadow-sm">
        <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-4 lg:px-5">
          {/* Brand */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white ring-2 ring-[#E6B332]/70">
              <img src="./favicon.svg" alt="NagarDrishti logo" className="h-7 w-7" />
            </div>
            <div className="hidden min-w-0 leading-tight min-[480px]:block">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                  {t.appName}
                </h1>
                <span className="hidden shrink-0 items-center gap-1 rounded bg-[#42B86A] px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  {t.badgeLive}
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-blue-100 sm:block">
                Government of Uttar Pradesh | Smart City Mission
              </p>
            </div>
          </div>

          {/* Center Nav (tablet & desktop) */}
          <nav className="no-scrollbar hidden min-w-0 items-center gap-1 overflow-x-auto rounded-md bg-[#0c2d4d] p-1 md:flex ring-1 ring-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onViewChange(item.id)}
                  className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'bg-white text-[#123B65] shadow-sm'
                      : 'text-blue-100 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.alert && (
                    <span className="ml-0.5 h-2 w-2 rounded-full bg-rose-500" title="Ledger tampered" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <select
              aria-label="Select Uttar Pradesh City"
              value={cityId}
              onChange={(e) => onCityChange(e.target.value as CityId)}
              className="max-w-[104px] truncate rounded border border-white/30 bg-white/10 px-2 py-2 text-xs font-medium text-white outline-none focus:border-[#E6B332] sm:max-w-none sm:px-2.5 [&>option]:text-slate-900"
            >
              {CITY_ORDER.map((id) => (
                <option key={id} value={id}>
                  {lang === 'hi' ? UP_CITIES[id].nameHi : UP_CITIES[id].name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onToggleLang}
              title="Switch English / Hindi"
              aria-label="Switch English / Hindi"
              className="flex h-9 items-center justify-center gap-1 rounded border border-white/30 bg-white/10 px-2 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settings}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={onOpenReport}
              aria-label={t.reportIssue}
              className="flex h-9 items-center justify-center gap-1 rounded bg-[#E6B332] px-2.5 text-xs font-semibold text-[#202938] shadow-sm transition hover:bg-[#f0c24a] active:scale-[0.98] sm:px-3"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span className="hidden sm:inline">{t.reportIssue}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Thumb-friendly bottom navigation for phones */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-300 bg-white md:hidden dark:border-slate-800 dark:bg-slate-950">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onViewChange(item.id)}
              className={`relative flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[10px] font-medium transition ${
                active
                  ? 'text-[#123B65] dark:text-[#42B86A]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {active && (
                <span className="absolute inset-x-4 top-0 h-0.5 rounded-b-full bg-[#E6B332]" />
              )}
              <Icon className="h-4 w-4 shrink-0" />
              <span className="w-full truncate text-center text-[9px] leading-tight">{item.label}</span>
              {item.alert && (
                <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
