export type CityId = 'lucknow' | 'varanasi' | 'kanpur' | 'prayagraj';

export type Language = 'en' | 'hi';

export type GrievanceCategory =
  | 'waste'
  | 'waterlogging'
  | 'pothole'
  | 'streetlight'
  | 'drainage'
  | 'air_dust';

export type GrievanceStatus = 'open' | 'clustered' | 'dispatched' | 'resolved';

export type SeverityLevel = 1 | 2 | 3 | 4 | 5;

export type ActiveView = 'home' | 'map' | 'routing' | 'analytics' | 'ledger' | 'predictive';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Ward {
  id: string;
  name: string;
  nameHi: string;
  population: number;
  center: LatLng;
}

export interface SmartBin {
  id: string;
  code: string;
  locationName: string;
  wardId: string;
  coords: LatLng;
  fillPercent: number;
  capacityKg: number;
  wasteType: 'mixed' | 'organic' | 'recyclable';
  temperatureC: number;
  batteryPercent: number;
  lastEmptiedHoursAgo: number;
}

export interface Depot {
  id: string;
  name: string;
  coords: LatLng;
  type: 'depot' | 'transfer_station';
}

export interface FleetTruck {
  id: string;
  callsign: string;
  driverName: string;
  capacityKg: number;
  fuelType: 'CNG' | 'EV' | 'Diesel';
  homeDepotId: string;
}

export interface ProofOfFix {
  afterPhotoDataUrl: string;
  verifiedAt: string;
  aiVerdict: 'verified' | 'suspicious' | 'rejected';
  aiScore: number; // legacy field: 0-100 heuristic visual-change score, not proof of completion
  aiReason: string;
  citizenVerified?: boolean;
  citizenVerifiedAt?: string;
}

export interface Grievance {
  id: string;
  ticketCode: string;
  cityId: CityId;
  wardId: string;
  category: GrievanceCategory;
  title: string;
  description: string;
  coords: LatLng;
  locationHint: string;
  severity: SeverityLevel;
  status: GrievanceStatus;
  createdAt: string; // ISO timestamp
  slaHours: number;
  reporterName: string;
  reporterChannel: 'web' | 'voice_hi' | 'voice_en' | 'whatsapp_sim' | 'iot_sensor';
  upvotes: number;
  photoDataUrl?: string;
  afterPhotoDataUrl?: string;
  proofOfFix?: ProofOfFix;
  resolvedAt?: string;
  reopenedCount?: number;
  aiSummary?: string;
  aiConfidence?: number;
  aiSource?: 'local_nlp' | 'gemini_live';
  duplicateOfId?: string;
  clusterId?: string;
  assignedTruckId?: string;
  auditHash: string;
}

export interface HotspotCluster {
  id: string;
  label: string;
  wardId: string;
  centroid: LatLng;
  radiusMeters: number;
  grievanceIds: string[];
  reportCount: number;
  avgSeverity: number;
  priorityScore: number; // 0-100 composite urgency score
  dominantCategory: GrievanceCategory;
  totalEstimatedKg: number;
  slaAtRiskCount: number;
}

export interface RouteStop {
  id: string;
  kind: 'depot' | 'bin' | 'hotspot' | 'transfer';
  label: string;
  coords: LatLng;
  demandKg: number;
  priority: number;
  refId?: string;
  etaMinutes: number;
  cumulativeLoadKg: number;
}

export interface TruckRoutePlan {
  truck: FleetTruck;
  color: string;
  stops: RouteStop[];
  baselineDistanceKm: number; // naive unoptimized ordering distance
  optimizedDistanceKm: number; // Nearest-Neighbor + 2-opt distance
  stopSetMatched: boolean;
  distanceSavedKm: number;
  distanceSavedPercent: number;
  totalLoadKg: number;
  utilizationPercent: number;
  estimatedMinutes: number;
  co2SavedKg: number;
  fuelSavedInr: number;
  geometry: LatLng[];
  waypointsCumDistKm: number[];
}

export interface CityOptimizationSummary {
  cityId: CityId;
  routes: TruckRoutePlan[];
  totalBaselineKm: number;
  totalOptimizedKm: number;
  totalSavedKm: number;
  totalSavedPercent: number;
  totalCo2SavedKg: number;
  totalFuelSavedInr: number;
  servicedStops: number;
  solverRuntimeMs: number;
  twoOptSwaps: number;
}

export interface AuditBlock {
  index: number;
  timestamp: string;
  action:
    | 'GENESIS'
    | 'GRIEVANCE_CREATED'
    | 'HOTSPOT_DETECTED'
    | 'ROUTE_DISPATCHED'
    | 'STATUS_RESOLVED'
    | 'PROOF_VERIFIED'
    | 'TICKET_REOPENED'
    | 'RISK_PREDICTED';
  cityId: CityId;
  entityId: string;
  summary: string;
  payload: string;
  prevHash: string;
  hash: string;
}

export interface AuditVerificationResult {
  valid: boolean;
  checkedCount: number;
  firstInvalidIndex: number | null;
  invalidIndices: number[];
}

export interface DroneTelemetry {
  id: string;
  callsign: string;
  coords: LatLng;
  altitudeM: number;
  batteryPercent: number;
  speedKmh: number;
  mission: string;
  orbitCenter: LatLng;
  orbitRadiusDeg: number;
  headingDeg: number;
}

export interface CityDataset {
  id: CityId;
  name: string;
  nameHi: string;
  division: string;
  center: LatLng;
  zoom: number;
  populationLakhs: number;
  wards: Ward[];
  depots: Depot[];
  fleet: FleetTruck[];
  bins: SmartBin[];
  initialGrievances: Omit<Grievance, 'auditHash'>[];
  drone: {
    id: string;
    callsign: string;
    orbitCenter: LatLng;
    orbitRadiusDeg: number;
    mission: string;
  };
}

export interface TriageResult {
  category: GrievanceCategory;
  severity: SeverityLevel;
  slaHours: number;
  confidence: number;
  summary: string;
  estimatedKg: number;
  source: 'local_nlp' | 'gemini_live';
  keywordsMatched: string[];
}

export interface DuplicateMatch {
  grievance: Grievance;
  distanceMeters: number;
  similarityScore: number; // 0-1
}

export interface SimulationState {
  running: boolean;
  progress: number; // 0-1 along loop
  speedMultiplier: 1 | 2 | 4;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface PredictiveRiskZone {
  id: string;
  wardId: string;
  wardName: string;
  centroid: LatLng;
  radiusMeters: number;
  riskLevel: RiskLevel;
  riskScore: number; // 0-100
  predictedIssue: GrievanceCategory;
  windowHours: number; // 24-72
  probability: number; // 0-1
  drivers: string[];
  recommendedAction: string;
  recommendedActionHi: string;
  expectedComplaints: number;
}

export interface CityRiskForecast {
  cityId: CityId;
  generatedAt: string;
  rainfallMm24h: number;
  rainfallMm72h: number;
  monsoonFactor: number; // 0-1
  zones: PredictiveRiskZone[];
  overallRisk: RiskLevel;
}
