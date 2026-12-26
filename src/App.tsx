import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  appendAuditBlock,
  createGenesisBlock,
  sha256Hex,
  verifyAuditChain,
} from './algorithms/auditLedger';
import { detectHotspotClusters } from './algorithms/clustering';
import { haversineMeters } from './algorithms/geo';
import { forecastCityRisk } from './algorithms/predictive';
import { verifyProofOfFix } from './algorithms/proofOfFix';
import { optimizeCityWasteRoutes } from './algorithms/vrpSolver';
import { AnalyticsView } from './components/AnalyticsView';
import { HomeView } from './components/HomeView';
import { WardIntelPanel } from './components/WardIntelPanel';
import { AuditLedgerView } from './components/AuditLedgerView';
import { Header } from './components/Header';
import { MapCanvas } from './components/MapCanvas';
import { OverviewSidebar, type MapLayerVisibility } from './components/OverviewSidebar';
import { PredictiveView } from './components/PredictiveView';
import { ReportModal } from './components/ReportModal';
import { RoutingView } from './components/RoutingView';
import { SettingsModal } from './components/SettingsModal';
import { CITY_ORDER, UP_CITIES } from './data/upCities';
import { translations } from './i18n/translations';
import {
  clearAllStoredData,
  downloadCsv,
  downloadJson,
  loadStoredGrievances,
  loadStoredLedger,
  saveStoredGrievances,
  saveStoredLedger,
} from './services/storage';
import type {
  ActiveView,
  AuditBlock,
  AuditVerificationResult,
  CityId,
  Grievance,
  GrievanceCategory,
  GrievanceStatus,
  HotspotCluster,
  Language,
  LatLng,
  PredictiveRiskZone,
  SimulationState,
  TriageResult,
} from './types/civic';

async function buildSeededState(): Promise<{
  grievancesByCity: Record<CityId, Grievance[]>;
  ledger: AuditBlock[];
}> {
  let ledger: AuditBlock[] = [await createGenesisBlock('lucknow')];
  const grievancesByCity = {} as Record<CityId, Grievance[]>;

  for (const cityId of CITY_ORDER) {
    const city = UP_CITIES[cityId];
    const seededList: Grievance[] = [];
    for (const raw of city.initialGrievances) {
      const digest = await sha256Hex(`${raw.ticketCode}|${raw.title}|${raw.createdAt}`);
      seededList.push({ ...raw, auditHash: digest });
    }
    grievancesByCity[cityId] = seededList;

    // Seed concise cryptographic anchor blocks for the top 2 reports per city
    for (const g of seededList.slice(0, 2)) {
      ledger = await appendAuditBlock(ledger, {
        action: 'GRIEVANCE_CREATED',
        cityId,
        entityId: g.ticketCode,
        summary: `[${city.name}] ${g.title} (P${g.severity})`,
        payload: { category: g.category, severity: g.severity, coords: g.coords },
        timestamp: g.createdAt,
      });
    }
  }

  return { grievancesByCity, ledger };
}

function emptyGrievanceMap(): Record<CityId, Grievance[]> {
  return {
    lucknow: [],
    varanasi: [],
    kanpur: [],
    prayagraj: [],
  };
}

export default function App() {
  const [cityId, setCityId] = useState<CityId>('lucknow');
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [lang, setLang] = useState<Language>('en');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 768,
  );

  const [grievancesByCity, setGrievancesByCity] =
    useState<Record<CityId, Grievance[]>>(emptyGrievanceMap);
  const [ledger, setLedger] = useState<AuditBlock[]>([]);
  const [originalLedgerBackup, setOriginalLedgerBackup] = useState<AuditBlock[] | null>(null);
  const [verification, setVerification] = useState<AuditVerificationResult>({
    valid: true,
    checkedCount: 0,
    firstInvalidIndex: null,
    invalidIndices: [],
  });

  const [categoryFilter, setCategoryFilter] = useState<GrievanceCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<GrievanceStatus | 'all'>('all');
  const [minSeverity, setMinSeverity] = useState<number>(1);
  const [binThreshold, setBinThreshold] = useState<number>(55);
  const [reoptNonce, setReoptNonce] = useState(0);

  const [layers, setLayers] = useState<MapLayerVisibility>({
    hotspots: true,
    grievances: true,
    bins: true,
    routes: true,
    drone: true,
    riskZones: true,
  });

  const [sim, setSim] = useState<SimulationState>({
    running: true,
    progress: 0.14,
    speedMultiplier: 1,
  });

  const [reportOpen, setReportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickMode, setPickMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<LatLng | null>(null);
  const [selectedWardId, setSelectedWardId] = useState<string>(UP_CITIES['lucknow'].wards[0].id);
  const [focusTarget, setFocusTarget] = useState<{
    coords: LatLng;
    zoom?: number;
    key: number;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initializedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Adapt sidebar to device class on orientation / window resize
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = (e: MediaQueryListEvent) => setSidebarOpen(e.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Bootstrap from localStorage or build real SHA-256 seeded state
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const storedG = loadStoredGrievances();
    const storedL = loadStoredLedger();

    if (storedG && storedL && storedL.length > 0) {
      setGrievancesByCity(storedG);
      setLedger(storedL);
      verifyAuditChain(storedL).then(setVerification);
    } else {
      buildSeededState().then(async ({ grievancesByCity: seededG, ledger: seededL }) => {
        setGrievancesByCity(seededG);
        setLedger(seededL);
        saveStoredGrievances(seededG);
        saveStoredLedger(seededL);
        setVerification(await verifyAuditChain(seededL));
      });
    }
  }, []);

  // Re-verify audit ledger whenever it updates
  useEffect(() => {
    if (ledger.length === 0) return;
    verifyAuditChain(ledger).then(setVerification);
  }, [ledger]);

  // Smooth fleet & drone simulation tick
  useEffect(() => {
    if (!sim.running) return;
    const timer = window.setInterval(() => {
      setSim((prev) => ({
        ...prev,
        progress: (prev.progress + 0.0042 * prev.speedMultiplier) % 1,
      }));
    }, 100);
    return () => window.clearInterval(timer);
  }, [sim.running, sim.speedMultiplier]);

  const city = UP_CITIES[cityId];
  const cityGrievances = grievancesByCity[cityId] ?? [];

  const filteredGrievances = useMemo(() => {
    return cityGrievances.filter((g) => {
      if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (g.severity < minSeverity) return false;
      return true;
    });
  }, [cityGrievances, categoryFilter, statusFilter, minSeverity]);

  const hotspots = useMemo(
    () => detectHotspotClusters(filteredGrievances, city.wards),
    [filteredGrievances, city.wards],
  );

  const allCityHotspots = useMemo(
    () => detectHotspotClusters(cityGrievances, city.wards),
    [cityGrievances, city.wards],
  );

  const riskForecast = useMemo(
    () => forecastCityRisk(city, cityGrievances, allCityHotspots),
    [city, cityGrievances, allCityHotspots],
  );

  const riskZones = riskForecast.zones;

  const optimization = useMemo(
    () => optimizeCityWasteRoutes(city, city.bins, allCityHotspots, binThreshold),
    [city, allCityHotspots, binThreshold, reoptNonce],
  );

  const t = translations[lang];

  const handleToggleLayer = (layer: keyof MapLayerVisibility) => {
    setLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const handleCityChange = (nextCity: CityId) => {
    setCityId(nextCity);
    setSelectedWardId(UP_CITIES[nextCity].wards[0].id);
    setPickedCoords(null);
    setPickMode(false);
    setCategoryFilter('all');
    setStatusFilter('all');
    setMinSeverity(1);
  };

  const findNearestWardId = (coords: LatLng): string => {
    let best = city.wards[0].id;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const w of city.wards) {
      const d = haversineMeters(coords, w.center);
      if (d < bestDist) {
        bestDist = d;
        best = w.id;
      }
    }
    return best;
  };

  const handleSubmitGrievance = async (payload: {
    title: string;
    description: string;
    locationHint: string;
    reporterName: string;
    coords: LatLng;
    photoDataUrl?: string;
    triage: TriageResult;
    channel: Grievance['reporterChannel'];
  }): Promise<Grievance> => {
    const seq = 1100 + cityGrievances.length + Math.floor(Math.random() * 80);
    const ticketCode = `ND-${cityId.slice(0, 3).toUpperCase()}-${seq}`;
    const createdAt = new Date().toISOString();

    const activeChain = originalLedgerBackup ?? ledger;
    const nextLedger = await appendAuditBlock(activeChain, {
      action: 'GRIEVANCE_CREATED',
      cityId,
      entityId: ticketCode,
      summary: `[${city.name}] ${payload.title} (${payload.triage.category}, P${payload.triage.severity})`,
      payload: {
        category: payload.triage.category,
        severity: payload.triage.severity,
        coords: payload.coords,
        aiSource: payload.triage.source,
      },
      timestamp: createdAt,
    });

    const newBlock = nextLedger[nextLedger.length - 1];
    const newGrievance: Grievance = {
      id: `grv-${Date.now()}`,
      ticketCode,
      cityId,
      wardId: findNearestWardId(payload.coords),
      category: payload.triage.category,
      title: payload.title,
      description: payload.description,
      coords: payload.coords,
      locationHint: payload.locationHint,
      severity: payload.triage.severity,
      status: 'open',
      createdAt,
      slaHours: payload.triage.slaHours,
      reporterName: payload.reporterName,
      reporterChannel: payload.channel,
      upvotes: 1,
      photoDataUrl: payload.photoDataUrl,
      aiSummary: payload.triage.summary,
      aiConfidence: payload.triage.confidence,
      aiSource: payload.triage.source,
      auditHash: newBlock.hash,
    };

    const updatedMap = {
      ...grievancesByCity,
      [cityId]: [newGrievance, ...cityGrievances],
    };
    setGrievancesByCity(updatedMap);
    saveStoredGrievances(updatedMap);
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);
    setPickMode(false);
    setFocusTarget({ coords: newGrievance.coords, zoom: 15, key: Date.now() });
    showToast(t.submitSuccess);
    return newGrievance;
  };

  const handleUpvoteGrievance = (id: string) => {
    const updated = {
      ...grievancesByCity,
      [cityId]: cityGrievances.map((g) => (g.id === id ? { ...g, upvotes: g.upvotes + 1 } : g)),
    };
    setGrievancesByCity(updated);
    saveStoredGrievances(updated);
    showToast(`Ticket upvoted (+1 civic priority weight).`);
  };

  const handleUploadAfterPhoto = async (grievanceId: string, file: File) => {
    const grievance = grievancesByCity[cityId].find((g) => g.id === grievanceId);
    if (!grievance) return;
    const photoDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('read-failed'));
      reader.readAsDataURL(file);
    });

    const verdict = await verifyProofOfFix(grievance.photoDataUrl, photoDataUrl, grievance.category);
    const proofOfFix = {
      afterPhotoDataUrl: photoDataUrl,
      verifiedAt: new Date().toISOString(),
      aiVerdict: verdict.verdict,
      aiScore: verdict.score,
      aiReason: verdict.reason,
    } as const;

    let status = grievance.status;
    let reopenedCount = grievance.reopenedCount ?? 0;
    let resolvedAt = grievance.resolvedAt;
    if (verdict.verdict === 'verified') {
      status = 'resolved';
      resolvedAt = new Date().toISOString();
    } else {
      status = 'open';
      reopenedCount = reopenedCount + (grievance.status === 'resolved' ? 1 : 0);
      resolvedAt = undefined;
    }

    const updated = {
      ...grievancesByCity,
      [cityId]: cityGrievances.map((g) =>
        g.id === grievanceId ? { ...g, afterPhotoDataUrl: photoDataUrl, proofOfFix, status, reopenedCount, resolvedAt } : g,
      ),
    };
    setGrievancesByCity(updated);
    saveStoredGrievances(updated);

    const activeChain = originalLedgerBackup ?? ledger;
    let nextLedger = await appendAuditBlock(activeChain, {
      action: verdict.verdict === 'verified' ? 'PROOF_VERIFIED' : 'TICKET_REOPENED',
      cityId,
      entityId: grievance.ticketCode,
      summary:
        verdict.verdict === 'verified'
          ? `Photo check returned a positive comparison for ${grievance.ticketCode} (${verdict.score}/100)`
          : `Photo check requires manual review for ${grievance.ticketCode} (${verdict.score}/100) — ticket reopened`,
      payload: { verdict: verdict.verdict, score: verdict.score, category: grievance.category },
    });
    if (verdict.verdict === 'verified') {
      nextLedger = await appendAuditBlock(nextLedger, {
        action: 'STATUS_RESOLVED',
        cityId,
        entityId: grievance.ticketCode,
        summary: `${grievance.ticketCode} resolved after a positive photo comparison`,
        payload: { score: verdict.score },
      });
    }
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);

    if (verdict.verdict === 'verified') showToast(`✅ ${grievance.ticketCode}: ${t.proofVerified} (${verdict.score}/100)`);
    else showToast(`⚠️ ${grievance.ticketCode}: ${verdict.verdict === 'rejected' ? t.proofRejected : t.proofSuspicious} (${verdict.score}/100)`);
  };

  const handleCitizenConfirm = async (grievanceId: string) => {
    const grievance = grievancesByCity[cityId].find((g) => g.id === grievanceId);
    if (!grievance || !grievance.proofOfFix) return;
    const updated = {
      ...grievancesByCity,
      [cityId]: cityGrievances.map((g) =>
        g.id === grievanceId && g.proofOfFix
          ? { ...g, proofOfFix: { ...g.proofOfFix, citizenVerified: true, citizenVerifiedAt: new Date().toISOString() } }
          : g,
      ),
    };
    setGrievancesByCity(updated);
    saveStoredGrievances(updated);
    const activeChain = originalLedgerBackup ?? ledger;
    const nextLedger = await appendAuditBlock(activeChain, {
      action: 'PROOF_VERIFIED',
      cityId,
      entityId: grievance.ticketCode,
      summary: `Citizen confirmed fix for ${grievance.ticketCode}`,
      payload: { citizenVerified: true },
    });
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);
    showToast(`✅ ${grievance.ticketCode}: ${t.citizenConfirmed}`);
  };

  const handlePreDeploy = async (zone: PredictiveRiskZone, opts?: { silent?: boolean; baseLedger?: AuditBlock[] }) => {
    const activeChain = opts?.baseLedger ?? originalLedgerBackup ?? ledger;
    let nextLedger = await appendAuditBlock(activeChain, {
      action: 'RISK_PREDICTED',
      cityId,
      entityId: zone.id,
      summary: `Predictive risk ${zone.riskScore}/100 in ${zone.wardName} (${zone.predictedIssue}, next ${zone.windowHours}h) — preventive action advised`,
      payload: { risk: zone.riskScore, probability: zone.probability, rainfallMm24h: riskForecast.rainfallMm24h },
    });
    nextLedger = await appendAuditBlock(nextLedger, {
      action: 'ROUTE_DISPATCHED',
      cityId,
      entityId: zone.id,
      summary: `Preventive team pre-deployed for ${zone.wardName}: ${zone.recommendedAction.slice(0, 90)}`,
      payload: { type: 'preventive_predeploy', ward: zone.wardName },
    });
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);
    if (!opts?.silent) {
      setActiveView('ledger');
      showToast(`🚨 Preventive action logged for ${zone.wardName} (risk ${zone.riskScore}/100)`);
    }
    return nextLedger;
  };

  const handleResolveGrievance = async (id: string) => {
    const target = cityGrievances.find((g) => g.id === id);
    if (!target) return;

    const updated = {
      ...grievancesByCity,
      [cityId]: cityGrievances.map((g) => (g.id === id ? { ...g, status: 'resolved' as const } : g)),
    };
    setGrievancesByCity(updated);
    saveStoredGrievances(updated);

    const activeChain = originalLedgerBackup ?? ledger;
    const nextLedger = await appendAuditBlock(activeChain, {
      action: 'STATUS_RESOLVED',
      cityId,
      entityId: target.ticketCode,
      summary: `[${city.name}] Marked resolved: ${target.title}`,
      payload: { previousStatus: target.status, ticketCode: target.ticketCode },
    });
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);
    showToast(`${target.ticketCode} marked resolved & sealed in ledger.`);
  };

  const handleDispatchFleet = async () => {
    const activeChain = originalLedgerBackup ?? ledger;
    const nextLedger = await appendAuditBlock(activeChain, {
      action: 'ROUTE_DISPATCHED',
      cityId,
      entityId: `DISP-${cityId.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
      summary: `[${city.name}] Dispatched ${optimization.routes.length} trucks (${optimization.servicedStops} stops, saved ${optimization.totalSavedKm} km / ${optimization.totalCo2SavedKg} kg CO₂)`,
      payload: {
        optimizedKm: optimization.totalOptimizedKm,
        baselineKm: optimization.totalBaselineKm,
        twoOptSwaps: optimization.twoOptSwaps,
      },
    });
    setLedger(nextLedger);
    setOriginalLedgerBackup(null);
    saveStoredLedger(nextLedger);
    setSim((prev) => ({ ...prev, running: true, progress: 0 }));
    showToast(t.dispatchedToast);
  };

  const handleSimulateTamper = () => {
    if (ledger.length < 2) return;
    setOriginalLedgerBackup(ledger);
    const targetIdx = Math.min(2, ledger.length - 1);
    const corrupted = ledger.map((b, i) =>
      i === targetIdx
        ? { ...b, summary: `${b.summary} [UNAUTHORIZED EDIT: severity reduced to P1]` }
        : b,
    );
    setLedger(corrupted);
    showToast(`Block #${targetIdx} altered! Watch SHA-256 verification flag the breach.`);
  };

  const handleRestoreTamper = () => {
    if (!originalLedgerBackup) return;
    setLedger(originalLedgerBackup);
    setOriginalLedgerBackup(null);
    showToast('Original verified SHA-256 chain restored.');
  };

  const handleVerifyChain = async () => {
    const result = await verifyAuditChain(ledger);
    setVerification(result);
    showToast(result.valid ? t.chainValid : t.chainTampered);
  };

  const handleExportJson = () => {
    downloadJson(`nagardrishti-${cityId}-export.json`, {
      exportedAt: new Date().toISOString(),
      city: city.name,
      grievances: cityGrievances,
      hotspots: allCityHotspots,
      optimization,
      auditLedger: ledger,
    });
  };

  const handleExportCsv = () => {
    downloadCsv(
      `nagardrishti-${cityId}-grievances.csv`,
      cityGrievances.map((g) => ({
        ticketCode: g.ticketCode,
        category: g.category,
        severity: g.severity,
        status: g.status,
        title: g.title,
        locationHint: g.locationHint,
        lat: g.coords.lat,
        lng: g.coords.lng,
        upvotes: g.upvotes,
        slaHours: g.slaHours,
        auditHash: g.auditHash,
      })),
    );
  };

  const handleResetDemo = async () => {
    clearAllStoredData();
    const { grievancesByCity: seededG, ledger: seededL } = await buildSeededState();
    setGrievancesByCity(seededG);
    setLedger(seededL);
    setOriginalLedgerBackup(null);
    saveStoredGrievances(seededG);
    saveStoredLedger(seededL);
    showToast('Demo dataset reset cleanly.');
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#F5F7FA] pb-[calc(64px+env(safe-area-inset-bottom,0px))] text-[#202938] md:pb-0">
      <Header
        cityId={cityId}
        onCityChange={handleCityChange}
        activeView={activeView}
        onViewChange={(v) => {
          setActiveView(v);
          if (v !== 'map') setPickMode(false);
        }}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        onOpenReport={() => {
          setReportOpen(true);
          setPickMode(false);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        ledgerValid={verification.valid}
      />

      {/* Main Content */}
      <main className="relative flex-1 overflow-hidden">
        {activeView === 'home' && (
          <HomeView
            lang={lang}
            city={city}
            grievances={cityGrievances}
            onNavigate={(v) => { setActiveView(v); if (v !== 'map') setPickMode(false); }}
            onOpenReport={() => { setReportOpen(true); setPickMode(false); }}
          />
        )}
        {activeView === 'map' && (
          <div className="relative flex h-full w-full flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
            {/* Mobile backdrop behind the slide-over sidebar */}
            {sidebarOpen && (
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setSidebarOpen(false)}
                className="absolute inset-0 z-[490] bg-slate-950/60 backdrop-blur-[2px] md:hidden"
              />
            )}

            {/* Collapsible Sidebar */}
            <div
              className={`absolute inset-y-0 left-0 z-[500] w-[min(88vw,340px)] shadow-2xl transition-transform duration-200 md:static md:w-[290px] md:shadow-none lg:w-[320px] xl:w-[340px] xl:shrink-0 ${
                sidebarOpen ? 'translate-x-0' : '-translate-x-full md:hidden'
              }`}
            >
              <OverviewSidebar
                lang={lang}
                onClose={() => setSidebarOpen(false)}
                city={city}
                grievances={cityGrievances}
                filteredGrievances={filteredGrievances}
                hotspots={hotspots}
                optimization={optimization}
                categoryFilter={categoryFilter}
                onCategoryFilter={setCategoryFilter}
                statusFilter={statusFilter}
                onStatusFilter={setStatusFilter}
                minSeverity={minSeverity}
                onMinSeverity={setMinSeverity}
                layers={layers}
                onToggleLayer={handleToggleLayer}
                sim={sim}
                onToggleSim={() => setSim((prev) => ({ ...prev, running: !prev.running }))}
                onResetSim={() => setSim((prev) => ({ ...prev, progress: 0, running: false }))}
                selectedWardId={selectedWardId}
                onSelectWard={(wardId) => {
                  setSelectedWardId(wardId);
                  const w = city.wards.find((x) => x.id === wardId);
                  if (w) setFocusTarget({ coords: w.center, zoom: 14, key: Date.now() });
                }}
                onFocusHotspot={(hs: HotspotCluster) => {
                  setSelectedWardId(hs.wardId);
                  setFocusTarget({ coords: hs.centroid, zoom: 15, key: Date.now() });
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                onFocusGrievance={(g: Grievance) => {
                  setSelectedWardId(g.wardId);
                  setFocusTarget({ coords: g.coords, zoom: 16, key: Date.now() });
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                onResolveGrievance={handleResolveGrievance}
                onUpvoteGrievance={handleUpvoteGrievance}
                onUploadAfterPhoto={handleUploadAfterPhoto}
                onCitizenConfirm={handleCitizenConfirm}
              />
            </div>

            <div className="relative flex min-h-[58vh] min-w-0 flex-1 flex-col xl:h-full xl:min-h-0">
              {/* GIS stats bar */}
              <div className="hidden border-b border-[#E4E8ED] bg-white px-4 py-2 lg:flex items-center gap-4 text-xs">
                <div className="flex items-center gap-2 pr-4 border-r border-[#E4E8ED]">
                  <span className="font-semibold text-[#202938]">{city.name}</span>
                  <span className="rounded bg-[#EAF4FF] px-2 py-0.5 font-medium text-[#0755B5]">{lang==='hi'?'GIS ऑपरेशन':'GIS Operations'}</span>
                </div>
                <div><span className="text-[#737D89]">{lang==='hi'?'कुल अनुरोध':'Requests logged'}</span> <span className="ml-1 font-bold text-[#202938]">{cityGrievances.length}</span></div>
                <div><span className="text-[#737D89]">{lang==='hi'?'खुला बैकलॉग':'Open backlog'}</span> <span className="ml-1 font-bold text-[#DC5555]">{cityGrievances.filter(g=>g.status!=='resolved').length}</span></div>
                <div><span className="text-[#737D89]">{lang==='hi'?'औसत प्रतिक्रिया':'Avg response'}</span> <span className="ml-1 font-bold text-[#202938]">{(cityGrievances.reduce((a,g)=>a+Math.min(g.slaHours,24),0)/Math.max(1,cityGrievances.length)).toFixed(1)}h</span></div>
                <div><span className="text-[#737D89]">{lang==='hi'?'सेवा स्तर':'Service level'}</span> <span className="ml-1 font-bold text-[#42B86A]">{Math.round((cityGrievances.filter(g=>g.status==='resolved').length/Math.max(1,cityGrievances.length))*100)}%</span></div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-[#737D89]">{lang==='hi'?'वार्ड':'Ward'}</span>
                  <select value={selectedWardId} onChange={(e)=>{ setSelectedWardId(e.target.value); const w=city.wards.find(x=>x.id===e.target.value); if(w) setFocusTarget({coords:w.center, zoom:14, key:Date.now()}); }} className="min-w-[160px] rounded-md border border-[#E4E8ED] bg-[#F5F7FA] px-2 py-1.5 text-xs font-medium text-[#202938] outline-none focus:border-[#0755B5]">
                    {city.wards.map(w => <option key={w.id} value={w.id}>{lang==='hi'?w.nameHi:w.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="relative min-h-0 flex-1">
                {/* Sidebar Toggle Button anchored inside map viewport */}
                <button
                  type="button"
                  onClick={() => setSidebarOpen((p) => !p)}
                  aria-label="Toggle sidebar"
                  className="absolute left-3 top-3 z-[460] flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4E8ED] bg-white/95 text-[#202938] shadow-md backdrop-blur md:h-9 md:w-9"
                >
                  {sidebarOpen ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeftOpen className="h-4 w-4" />
                  )}
                </button>

                <MapCanvas
                  city={city}
                  darkMode={darkMode}
                  lang={lang}
                  grievances={filteredGrievances}
                  bins={city.bins}
                  hotspots={hotspots}
                  optimization={optimization}
                  layers={layers}
                  sim={sim}
                  focusTarget={focusTarget}
                  pickMode={pickMode}
                  pickedCoords={pickedCoords}
                  sidebarOpen={sidebarOpen}
                  riskZones={riskZones}
                  onMapPick={(coords) => {
                    setPickedCoords(coords);
                    setPickMode(false);
                    setReportOpen(true);
                  }}
                />
              </div>
            </div>

            <WardIntelPanel
              lang={lang}
              city={city}
              ward={city.wards.find((w) => w.id === selectedWardId) ?? city.wards[0]}
              grievances={cityGrievances}
              hotspots={allCityHotspots}
            />
          </div>
        )}

        {activeView === 'predictive' && (
          <div className="h-full overflow-y-auto overscroll-contain pb-safe">
            <PredictiveView
              lang={lang}
              forecast={riskForecast}
              onFocusZone={(z) => {
                setActiveView('map');
                setFocusTarget({ coords: z.centroid, zoom: 14, key: Date.now() });
              }}
              onPreDeploy={handlePreDeploy}
              onPreDeployAll={async () => {
                const high = riskForecast.zones.filter(z => z.riskLevel === 'high' || z.riskLevel === 'critical');
                if (high.length === 0) { showToast('No high/critical risk zones right now.'); return; }
                let next = originalLedgerBackup ?? ledger;
                for (const z of high) { next = await handlePreDeploy(z, { silent: true, baseLedger: next }); }
                setActiveView('ledger');
                showToast(`🚨 Preventive actions logged for ${high.length} high-risk zones.`);
              }}
            />
          </div>
        )}

        {activeView === 'routing' && (
          <div className="h-full overflow-y-auto overscroll-contain pb-safe">
            <RoutingView
              lang={lang}
              optimization={optimization}
              sim={sim}
              onToggleSim={() => setSim((prev) => ({ ...prev, running: !prev.running }))}
              onReoptimize={() => {
                setReoptNonce((n) => n + 1);
                showToast(`2-opt re-solved in ${optimization.solverRuntimeMs}ms.`);
              }}
              onDispatchFleet={handleDispatchFleet}
              binThreshold={binThreshold}
              onBinThresholdChange={setBinThreshold}
            />
          </div>
        )}

        {activeView === 'analytics' && (
          <div className="h-full overflow-y-auto overscroll-contain pb-safe">
            <AnalyticsView
              city={city}
              lang={lang}
              darkMode={darkMode}
              grievances={cityGrievances}
              optimization={optimization}
              onFocusGrievance={(g) => {
                setActiveView('map');
                setSelectedWardId(g.wardId);
                setFocusTarget({ coords: g.coords, zoom: 16, key: Date.now() });
              }}
            />
          </div>
        )}

        {activeView === 'ledger' && (
          <div className="h-full overflow-y-auto overscroll-contain pb-safe">
            <AuditLedgerView
              lang={lang}
              ledger={ledger}
              verification={verification}
              tamperedActive={originalLedgerBackup !== null}
              onVerify={handleVerifyChain}
              onSimulateTamper={handleSimulateTamper}
              onRestoreTamper={handleRestoreTamper}
            />
          </div>
        )}
      </main>

      {/* Modals */}
      <ReportModal
        open={reportOpen}
        city={city}
        lang={lang}
        grievances={cityGrievances}
        pickedCoords={pickedCoords}
        onStartPickOnMap={() => {
          setReportOpen(false);
          setActiveView('map');
          setPickMode(true);
          showToast(t.pickOnMapHint);
        }}
        onClose={() => setReportOpen(false)}
        onUpvoteDuplicate={handleUpvoteGrievance}
        onSubmitGrievance={handleSubmitGrievance}
      />

      <SettingsModal
        open={settingsOpen}
        lang={lang}
        onClose={() => setSettingsOpen(false)}
        onExportJson={handleExportJson}
        onExportCsv={handleExportCsv}
        onResetDemo={handleResetDemo}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="bottom-safe fixed left-1/2 z-[1200] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 truncate rounded-full border border-[#123B65]/30 bg-slate-900/95 px-4 py-2 text-center text-xs font-semibold text-[#8fd3b0] shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
