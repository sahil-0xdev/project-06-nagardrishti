import type { GrievanceCategory, GrievanceStatus, Language } from '../types/civic';

type TranslationDict = {
  appName: string;
  tagline: string;
  badgeLive: string;
  navHome: string;
  navMap: string;
  navRouting: string;
  navAnalytics: string;
  navLedger: string;
  navPredictive: string;
  reportIssue: string;
  settings: string;
  activeGrievances: string;
  hotspotsDetected: string;
  slaAtRisk: string;
  co2Saved: string;
  fuelSaved: string;
  distanceSaved: string;
  allCategories: string;
  allStatuses: string;
  minSeverity: string;
  priorityHotspots: string;
  noHotspots: string;
  layers: string;
  layerHotspots: string;
  layerGrievances: string;
  layerBins: string;
  layerRoutes: string;
  layerDrone: string;
  startSim: string;
  pauseSim: string;
  resetSim: string;
  reoptimize: string;
  optimizationTitle: string;
  optimizationSubtitle: string;
  baselineDist: string;
  optimizedDist: string;
  solverRuntime: string;
  twoOptSwaps: string;
  stopsServiced: string;
  utilization: string;
  dispatchAll: string;
  dispatchedToast: string;
  manifest: string;
  analyticsTitle: string;
  analyticsSubtitle: string;
  byCategory: string;
  byWard: string;
  slaTrend: string;
  routeComparison: string;
  ledgerTitle: string;
  ledgerSubtitle: string;
  verifyChain: string;
  simulateTamper: string;
  restoreChain: string;
  chainValid: string;
  chainTampered: string;
  reportTitle: string;
  reportSubtitle: string;
  useGps: string;
  pickOnMap: string;
  voiceRecord: string;
  voiceStop: string;
  voiceUnsupported: string;
  titleLabel: string;
  descLabel: string;
  locationLabel: string;
  reporterLabel: string;
  photoLabel: string;
  aiPreview: string;
  duplicateWarning: string;
  upvoteExisting: string;
  submitNew: string;
  cancel: string;
  submitSuccess: string;
  receiptTitle: string;
  done: string;
  markResolved: string;
  upvote: string;
  verifyFix: string;
  uploadAfterPhoto: string;
  proofVerdict: string;
  proofVerified: string;
  proofSuspicious: string;
  proofRejected: string;
  citizenConfirm: string;
  citizenConfirmed: string;
  reopenTicket: string;
  reopened: string;
  predictiveTitle: string;
  predictiveSubtitle: string;
  rainfall24: string;
  rainfall72: string;
  overallRisk: string;
  riskZones: string;
  predictedWindow: string;
  probability: string;
  drivers: string;
  recommendedAction: string;
  preDeploy: string;
  expectedComplaints: string;
  riskLow: string;
  riskMedium: string;
  riskHigh: string;
  riskCritical: string;
  noRiskZones: string;
  exportJson: string;
  exportCsv: string;
  resetDemo: string;
  apiKeyLabel: string;
  apiKeyHint: string;
  save: string;
  pickOnMapHint: string;
  categories: Record<GrievanceCategory, string>;
  statuses: Record<GrievanceStatus, string>;
};

export const translations: Record<Language, TranslationDict> = {
  en: {
    appName: 'NagarDrishti',
    tagline: 'UP Smart Civic & Waste Telemetry OS',
    badgeLive: 'GIS DEMO',
    navHome: 'Home',
    navMap: 'GIS Map',
    navRouting: 'Route Optimizer',
    navAnalytics: 'Analytics',
    navLedger: 'Audit Ledger',
    navPredictive: 'Risk Score',
    reportIssue: 'Report Issue',
    settings: 'Settings',
    activeGrievances: 'Open Issues',
    hotspotsDetected: 'Hotspots',
    slaAtRisk: 'SLA At Risk',
    co2Saved: 'CO₂ Saved',
    fuelSaved: 'Fuel Saved',
    distanceSaved: 'Route Saved',
    allCategories: 'All Categories',
    allStatuses: 'All Statuses',
    minSeverity: 'Severity',
    priorityHotspots: 'Priority Hotspots (DBSCAN)',
    noHotspots: 'No active hotspots match current filters.',
    layers: 'Map Layers',
    layerHotspots: 'Clusters',
    layerGrievances: 'Reports',
    layerBins: 'Smart Bins',
    layerRoutes: '2-Opt Routes',
    layerDrone: 'Drone',
    startSim: 'Simulate Fleet',
    pauseSim: 'Pause Fleet',
    resetSim: 'Reset',
    reoptimize: 'Re-run 2-Opt',
    optimizationTitle: 'Dynamic Waste Route Optimization (VRP + 2-Opt)',
    optimizationSubtitle:
      'Capacity-aware Nearest-Neighbor initialization refined via 2-opt edge swaps across high-fill IoT bins and DBSCAN grievance hotspots.',
    baselineDist: 'Naive Baseline',
    optimizedDist: '2-Opt Optimized',
    solverRuntime: 'Solver Runtime',
    twoOptSwaps: '2-Opt Swaps',
    stopsServiced: 'Stops Serviced',
    utilization: 'Load Utilization',
    dispatchAll: 'Dispatch Fleet & Log SHA-256',
    dispatchedToast: 'Fleet dispatch order cryptographically logged to Audit Ledger.',
    manifest: 'Ordered Stop Manifest',
    analyticsTitle: 'Civic Telemetry & SLA Performance',
    analyticsSubtitle:
      'Real-time breakdown of ward grievance loads, category shares, 7-day SLA adherence, and fleet optimization savings.',
    byCategory: 'Grievances by Category',
    byWard: 'Ward Load & Open Count',
    slaTrend: '7-Day SLA Compliance (%)',
    routeComparison: 'Truck Route: Naive vs 2-Opt (km)',
    ledgerTitle: 'SHA-256 Tamper-Evident Audit Ledger',
    ledgerSubtitle:
      'Every citizen grievance, cluster escalation, dispatch order, and resolution is cryptographically chained using the browser Web Crypto API.',
    verifyChain: 'Verify Integrity',
    simulateTamper: 'Demo: Tamper Block',
    restoreChain: 'Restore Original',
    chainValid: 'Chain Verified — Zero Tampering Detected',
    chainTampered: 'Integrity Breach Detected — Hash Mismatch!',
    reportTitle: 'Citizen Grievance Portal',
    reportSubtitle: 'Speak in Hindi/English, drop a pin, or attach a photo for instant AI triage.',
    useGps: 'Use GPS',
    pickOnMap: 'Pick on Map',
    voiceRecord: 'Voice Input',
    voiceStop: 'Stop Listening',
    voiceUnsupported: 'Web Speech API is not supported in this browser; please type instead.',
    titleLabel: 'Issue Headline',
    descLabel: 'Details (English, Hindi, or Hinglish)',
    locationLabel: 'Landmark / Street',
    reporterLabel: 'Your Name (Optional)',
    photoLabel: 'Attach Photo Evidence',
    aiPreview: 'Live AI Triage',
    duplicateWarning: 'Possible Duplicate Report Nearby',
    upvoteExisting: 'Upvote Existing Ticket',
    submitNew: 'Submit & Mint Receipt',
    cancel: 'Cancel',
    submitSuccess: 'Grievance recorded, clustered, and sealed with SHA-256.',
    receiptTitle: 'Tamper-Evident Citizen Receipt',
    done: 'Done',
    markResolved: 'Mark Resolved',
    upvote: 'Upvote',
    verifyFix: 'Run Photo Check',
    uploadAfterPhoto: 'Upload after-repair photo',
    proofVerdict: 'Photo Check',
    proofVerified: 'Photo comparison positive · confirm with citizen',
    proofSuspicious: 'Manual review recommended',
    proofRejected: 'Photos look nearly identical',
    citizenConfirm: 'Citizen confirm fix',
    citizenConfirmed: 'Citizen confirmed',
    reopenTicket: 'Reopen ticket',
    reopened: 'Ticket reopened for inspection',
    predictiveTitle: 'Civic Risk Score',
    predictiveSubtitle: 'Rule-based 24–72 hour estimate from demonstration rainfall, stored complaints, drainage indicators and hotspot history. Not an official weather forecast.',
    rainfall24: 'Rainfall (24h)',
    rainfall72: 'Rainfall (72h)',
    overallRisk: 'Overall risk',
    riskZones: 'Future-risk zones',
    predictedWindow: 'Prediction window',
    probability: 'Probability',
    drivers: 'Why this risk',
    recommendedAction: 'Suggested action',
    preDeploy: 'Preventive action',
    expectedComplaints: 'Expected complaints',
    riskLow: 'Low',
    riskMedium: 'Medium',
    riskHigh: 'High',
    riskCritical: 'Critical',
    noRiskZones: 'No elevated risk zones for current filters.',
    exportJson: 'Export JSON',
    exportCsv: 'Export CSV',
    resetDemo: 'Reset Demo Data',
    apiKeyLabel: 'Optional Gemini API Key (Live Multimodal Triage)',
    apiKeyHint:
      'Stored only in this browser tab’s sessionStorage. Leave empty to use the built-in offline bilingual NLP engine.',
    save: 'Save',
    pickOnMapHint: 'Click anywhere on the map to pin the exact grievance location.',
    categories: {
      waste: 'Solid Waste',
      waterlogging: 'Waterlogging',
      pothole: 'Road / Pothole',
      streetlight: 'Streetlight',
      drainage: 'Open Drain',
      air_dust: 'Air / Dust',
    },
    statuses: {
      open: 'Open',
      clustered: 'Clustered',
      dispatched: 'Dispatched',
      resolved: 'Resolved',
    },
  },
  hi: {
    appName: 'नगरदृष्टि',
    tagline: 'उ.प्र. स्मार्ट नागरिक व अपशिष्ट टेलीमेट्री ओएस',
    badgeLive: 'GIS डेमो',
    navHome: 'होम',
    navMap: 'GIS मानचित्र',
    navRouting: 'रूट ऑप्टिमाइज़र',
    navAnalytics: 'विश्लेषण',
    navLedger: 'ऑडिट लेजर',
    navPredictive: 'जोखिम स्कोर',
    reportIssue: 'शिकायत दर्ज करें',
    settings: 'सेटिंग्स',
    activeGrievances: 'सक्रिय शिकायतें',
    hotspotsDetected: 'हॉटस्पॉट',
    slaAtRisk: 'SLA जोखिम',
    co2Saved: 'CO₂ बचत',
    fuelSaved: 'ईंधन बचत',
    distanceSaved: 'दूरी बचत',
    allCategories: 'सभी श्रेणियां',
    allStatuses: 'सभी स्थितियां',
    minSeverity: 'गंभीरता',
    priorityHotspots: 'प्राथमिकता हॉटस्पॉट (DBSCAN)',
    noHotspots: 'वर्तमान फ़िल्टर से कोई हॉटस्पॉट मेल नहीं खाता।',
    layers: 'मैप लेयर',
    layerHotspots: 'क्लस्टर',
    layerGrievances: 'शिकायतें',
    layerBins: 'स्मार्ट डस्टबिन',
    layerRoutes: '2-Opt रूट',
    layerDrone: 'ड्रोन',
    startSim: 'फ्लीट चलाएं',
    pauseSim: 'रोकें',
    resetSim: 'रीसेट',
    reoptimize: '2-Opt दोबारा चलाएं',
    optimizationTitle: 'डायनामिक कचरा रूट ऑप्टिमाइजेशन (VRP + 2-Opt)',
    optimizationSubtitle:
      'IoT स्मार्ट डस्टबिन और DBSCAN हॉटस्पॉट के लिए 2-opt एल्गोरिदम से अनुकूलित कचरा वाहन मार्ग।',
    baselineDist: 'साधारण मार्ग',
    optimizedDist: '2-Opt अनुकूलित',
    solverRuntime: 'सॉल्वर समय',
    twoOptSwaps: '2-Opt स्वैप',
    stopsServiced: 'कवर स्टॉप',
    utilization: 'लोड उपयोग',
    dispatchAll: 'वाहन भेजें और SHA-256 लॉग करें',
    dispatchedToast: 'फ्लीट डिस्पैच आदेश ऑडिट लेजर में सुरक्षित रूप से दर्ज किया गया।',
    manifest: 'क्रमबद्ध स्टॉप सूची',
    analyticsTitle: 'नागरिक टेलीमेट्री व SLA प्रदर्शन',
    analyticsSubtitle:
      'वार्ड शिकायत भार, श्रेणी विवरण, 7-दिवसीय SLA अनुपालन और रूट बचत का रीयल-टाइम विश्लेषण।',
    byCategory: 'श्रेणी के अनुसार शिकायतें',
    byWard: 'वार्ड लोड व सक्रिय मामले',
    slaTrend: '7-दिवसीय SLA अनुपालन (%)',
    routeComparison: 'वाहन मार्ग: साधारण बनाम 2-Opt (किमी)',
    ledgerTitle: 'SHA-256 छेड़छाड़-रोधी ऑडिट लेजर',
    ledgerSubtitle:
      'हर नागरिक शिकायत, क्लस्टर अलर्ट और डिस्पैच आदेश Web Crypto API द्वारा क्रिप्टोग्राफिक रूप से जुड़ा है।',
    verifyChain: 'सत्यता जांचें',
    simulateTamper: 'डेमो: डेटा बदलें',
    restoreChain: 'मूल बहाल करें',
    chainValid: 'श्रृंखला सत्यापित — कोई छेड़छाड़ नहीं मिली',
    chainTampered: 'अखंडता भंग — हैश मेल नहीं खाया!',
    reportTitle: 'नागरिक शिकायत पोर्टल',
    reportSubtitle: 'हिंदी/अंग्रेज़ी में बोलें, मैप पर पिन चुनें या फोटो अपलोड करें।',
    useGps: 'GPS उपयोग करें',
    pickOnMap: 'मैप पर चुनें',
    voiceRecord: 'बोलकर लिखें',
    voiceStop: 'सुनना बंद करें',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है; कृपया टाइप करें।',
    titleLabel: 'शिकायत शीर्षक',
    descLabel: 'विवरण (हिंदी, अंग्रेज़ी या हिंग्लिश)',
    locationLabel: 'लैंडमार्क / गली',
    reporterLabel: 'आपका नाम (वैकल्पिक)',
    photoLabel: 'फोटो प्रमाण जोड़ें',
    aiPreview: 'लाइव AI मूल्यांकन',
    duplicateWarning: 'पास में पहले से मिलती-जुलती शिकायत',
    upvoteExisting: 'मौजूदा टिकट को समर्थन दें',
    submitNew: 'शिकायत भेजें व रसीद पाएं',
    cancel: 'रद्द करें',
    submitSuccess: 'शिकायत दर्ज, क्लस्टर और SHA-256 से सील की गई।',
    receiptTitle: 'सुरक्षित नागरिक रसीद',
    done: 'पूर्ण',
    markResolved: 'हल चिह्नित करें',
    upvote: 'समर्थन',
    verifyFix: 'फोटो जांच चलाएं',
    uploadAfterPhoto: 'मरम्मत के बाद फोटो अपलोड करें',
    proofVerdict: 'फोटो जांच',
    proofVerified: 'फोटो तुलना सकारात्मक · नागरिक से पुष्टि करें',
    proofSuspicious: 'मैन्युअल जांच सुझाई गई',
    proofRejected: 'दोनों फोटो लगभग समान हैं',
    citizenConfirm: 'नागरिक पुष्टि',
    citizenConfirmed: 'नागरिक ने पुष्टि की',
    reopenTicket: 'टिकट फिर खोलें',
    reopened: 'टिकट जांच के लिए फिर खोला गया',
    predictiveTitle: 'नागरिक जोखिम स्कोर',
    predictiveSubtitle: 'डेमो बारिश, सहेजी शिकायतों, ड्रेनेज संकेतों और हॉटस्पॉट इतिहास से नियम-आधारित 24–72 घंटे का अनुमान। यह आधिकारिक मौसम पूर्वानुमान नहीं है।',
    rainfall24: 'बारिश (24 घंटे)',
    rainfall72: 'बारिश (72 घंटे)',
    overallRisk: 'कुल जोखिम',
    riskZones: 'भविष्य-जोखिम क्षेत्र',
    predictedWindow: 'पूर्वानुमान विंडो',
    probability: 'संभावना',
    drivers: 'जोखिम कारण',
    recommendedAction: 'सुझाई गई कार्रवाई',
    preDeploy: 'निवारक कार्रवाई',
    expectedComplaints: 'अनुमानित शिकायतें',
    riskLow: 'कम',
    riskMedium: 'मध्यम',
    riskHigh: 'उच्च',
    riskCritical: 'गंभीर',
    noRiskZones: 'वर्तमान फ़िल्टर के लिए कोई उन्नत जोखिम क्षेत्र नहीं।',
    exportJson: 'JSON डाउनलोड',
    exportCsv: 'CSV डाउनलोड',
    resetDemo: 'डेमो डेटा रीसेट',
    apiKeyLabel: 'वैकल्पिक Gemini API कुंजी (लाइव मल्टीमोडल ट्राइएज)',
    apiKeyHint:
      'केवल इस ब्राउज़र टैब के sessionStorage में सहेजी जाती है। खाली छोड़ने पर स्थानीय ऑफ़लाइन NLP इंजन काम करेगा।',
    save: 'सहेजें',
    pickOnMapHint: 'सटीक स्थान पिन करने के लिए मैप पर कहीं भी क्लिक करें।',
    categories: {
      waste: 'ठोस कचरा',
      waterlogging: 'जलभराव',
      pothole: 'सड़क / गड्ढा',
      streetlight: 'स्ट्रीटलाइट',
      drainage: 'खुली नाली',
      air_dust: 'वायु / धूल',
    },
    statuses: {
      open: 'खुला',
      clustered: 'क्लस्टर',
      dispatched: 'वाहन भेजा गया',
      resolved: 'हल',
    },
  },
};

export const CATEGORY_COLORS: Record<GrievanceCategory, string> = {
  waste: '#10b981',
  waterlogging: '#38bdf8',
  pothole: '#f59e0b',
  streetlight: '#a855f7',
  drainage: '#f43f5e',
  air_dust: '#94a3b8',
};

export const SEVERITY_COLORS: Record<number, string> = {
  1: '#64748b',
  2: '#38bdf8',
  3: '#eab308',
  4: '#f97316',
  5: '#ef4444',
};

export const ROUTE_COLORS = ['#10b981', '#38bdf8', '#f59e0b', '#a855f7'];
