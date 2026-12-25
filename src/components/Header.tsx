import {
  BarChart3,
  Globe,
  Map as MapIcon,
  Moon,
  Plus,
  Route,
  Settings,
  ShieldCheck,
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
    { id: 'map', label: t.navMap, icon: MapIcon },
    { id: 'routing', label: t.navRouting, icon: Route },
    { id: 'analytics', label: t.navAnalytics, icon: BarChart3 },
    { id: 'ledger', label: t.navLedger, icon: ShieldCheck, alert: !ledgerValid },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 lg:px-5">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/40">
            <img src="./favicon.svg" alt="NagarDrishti logo" className="h-7 w-7" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-slate-950" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {t.appName}
              </h1>
              <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-emerald-700 ring-1 ring-emerald-500/30 sm:inline-flex dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {t.badgeLive}
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-500 sm:block dark:text-slate-400">
              {t.tagline}
            </p>
          </div>
        </div>

        {/* Center Nav */}
        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1 lg:order-2 lg:w-auto dark:bg-slate-900/90 dark:ring-1 dark:ring-slate-800">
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
                    ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/25'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.alert && (
                  <span className="ml-0.5 h-2 w-2 rounded-full bg-rose-500" title="Ledger tampered" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="order-2 flex items-center gap-1.5 lg:order-3">
          <select
            aria-label="Select Uttar Pradesh City"
            value={cityId}
            onChange={(e) => onCityChange(e.target.value as CityId)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
            className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60 dark:hover:text-emerald-300"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 transition hover:border-emerald-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-sm shadow-emerald-500/30 transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">{t.reportIssue}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
