import type {
  DuplicateMatch,
  Grievance,
  GrievanceCategory,
  LatLng,
  SeverityLevel,
  TriageResult,
} from '../types/civic';
import { haversineMeters } from './geo';

const CATEGORY_KEYWORDS: Record<GrievanceCategory, string[]> = {
  waste: [
    'garbage', 'trash', 'waste', 'dump', 'litter', 'bin', 'dustbin', 'plastic', 'smell',
    'kachra', 'kuda', 'gandagi', 'badbu', 'safai', 'कचरा', 'कूड़ा', 'गंदगी', 'बदबू', 'डस्टबिन', 'सफाई',
  ],
  waterlogging: [
    'waterlog', 'flood', 'water', 'stagnant', 'rain', 'overflow', 'puddle', 'monsoon',
    'jalbharav', 'paani', 'baadh', 'bhar gaya', 'जलभराव', 'पानी', 'बाढ़', 'भरा',
  ],
  pothole: [
    'pothole', 'road', 'crack', 'broken', 'asphalt', 'pit', 'accident', 'highway', 'street',
    'gaddha', 'sadak', 'toot', 'gadda', 'गड्ढा', 'सड़क', 'टूटी', 'दुर्घटना',
  ],
  streetlight: [
    'light', 'streetlight', 'lamp', 'dark', 'pole', 'bulb', 'power', 'electricity', 'night',
    'andhera', 'batti', 'khamba', 'लाइट', 'अंधेरा', 'बत्ती', 'खंभा', 'बिजली',
  ],
  drainage: [
    'drain', 'sewer', 'manhole', 'gutter', 'sludge', 'blocked', 'clog', 'open drain', 'nullah',
    'naali', 'nala', 'sewage', 'chowk', 'नाली', 'नाला', 'सीवर', 'मैनहोल', 'जाम',
  ],
  air_dust: [
    'dust', 'smoke', 'air', 'pollution', 'smog', 'burning', 'construction', 'toxic', 'fumes',
    'dhua', 'dhool', 'pradushan', 'धुआं', 'धूल', 'प्रदूषण', 'हवा',
  ],
};

const CRITICAL_TERMS = [
  'emergency', 'hospital', 'school', 'accident', 'injured', 'toxic', 'fire', 'child', 'collapse',
  'open manhole', 'urgent', 'severe', 'blocked completely', 'epidemic', 'dengue', 'overflowing',
  'khatra', 'turant', 'gambhir', 'bimaari', 'aspataal', 'खतरा', 'तुरंत', 'गंभीर', 'अस्पताल', 'स्कूल', 'डेंगू',
];

const ELEVATED_TERMS = [
  'days', 'week', 'huge', 'big', 'stink', 'traffic', 'stuck', 'broken', 'dark', 'unbearable',
  'hafta', 'bahut', 'bada', 'jam', 'जाम', 'बड़ा', 'बहुत', 'हफ्ता',
];

const CATEGORY_DEFAULT_SLA: Record<GrievanceCategory, number> = {
  drainage: 12,
  waterlogging: 12,
  waste: 18,
  pothole: 36,
  streetlight: 24,
  air_dust: 24,
};

const CATEGORY_WEIGHT_ESTIMATE: Record<GrievanceCategory, number> = {
  waste: 320,
  drainage: 160,
  waterlogging: 100,
  pothole: 80,
  air_dust: 60,
  streetlight: 0,
};

function termMatches(text: string, term: string): boolean {
  // Use word boundaries for short ASCII terms so "pit" never matches "hospital"
  if (/^[a-z0-9]+$/i.test(term)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}`, 'i').test(text);
  }
  return text.includes(term);
}

/**
 * Deterministic bilingual (English / Hindi / Hinglish) triage classifier.
 * Runs instantaneously offline with zero API dependency; optionally enhanced by Gemini.
 */
export function classifyGrievanceLocal(title: string, description: string): TriageResult {
  const combined = `${title} ${description}`.toLowerCase();
  const matched: string[] = [];

  let bestCategory: GrievanceCategory = 'waste';
  let bestScore = 0;

  for (const [category, words] of Object.entries(CATEGORY_KEYWORDS) as [
    GrievanceCategory,
    string[],
  ][]) {
    let score = 0;
    for (const w of words) {
      if (termMatches(combined, w)) {
        score += w.length >= 5 ? 1.4 : 1;
        matched.push(w);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category;
    }
  }

  let severityNum = 2;
  if (bestScore > 0) severityNum = 3;
  const criticalHits = CRITICAL_TERMS.filter((t) => termMatches(combined, t));
  const elevatedHits = ELEVATED_TERMS.filter((t) => termMatches(combined, t));

  if (criticalHits.length > 0) severityNum = Math.min(5, severityNum + 2);
  else if (elevatedHits.length >= 2) severityNum = Math.min(5, severityNum + 1);
  else if (elevatedHits.length === 1 && bestCategory !== 'streetlight') {
    severityNum = Math.min(4, severityNum + 1);
  }

  const severity = Math.max(1, Math.min(5, severityNum)) as SeverityLevel;
  const baseSla = CATEGORY_DEFAULT_SLA[bestCategory];
  const slaHours = severity >= 5 ? Math.max(6, Math.round(baseSla * 0.5)) : baseSla;
  const confidence = Math.min(0.94, 0.58 + bestScore * 0.08 + criticalHits.length * 0.06);

  const summary =
    matched.length > 0
      ? `Classified as ${bestCategory.replace('_', ' ')} (P${severity}) based on signals: ${[...new Set([...matched, ...criticalHits])].slice(0, 4).join(', ')}. SLA window set to ${slaHours}h.`
      : `Default civic queue classification (${bestCategory.replace('_', ' ')} · P${severity}). Add specific keywords for higher confidence.`;

  return {
    category: bestCategory,
    severity,
    slaHours,
    confidence: Number(confidence.toFixed(2)),
    summary,
    estimatedKg: Math.round(CATEGORY_WEIGHT_ESTIMATE[bestCategory] * (0.75 + severity * 0.15)),
    source: 'local_nlp',
    keywordsMatched: [...new Set(matched)].slice(0, 6),
  };
}

function tokenize(text: string): Set<string> {
  const stopWords = new Set(['the', 'and', 'for', 'near', 'with', 'from', 'that', 'this', 'hai', 'mein', 'aur', 'par', 'ke', 'ki', 'ka']);
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w));
  return new Set(tokens);
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) {
    if (b.has(x)) inter++;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Spatial + lexical duplicate detector to prevent fragmented citizen tickets.
 */
export function findNearbyDuplicates(
  existing: Grievance[],
  coords: LatLng,
  category: GrievanceCategory,
  title: string,
  description: string,
  maxRadiusMeters = 450,
): DuplicateMatch[] {
  const incomingTokens = tokenize(`${title} ${description}`);
  const matches: DuplicateMatch[] = [];

  for (const g of existing) {
    if (g.status === 'resolved') continue;
    const dist = haversineMeters(coords, g.coords);
    if (dist > maxRadiusMeters) continue;

    const existingTokens = tokenize(`${g.title} ${g.description}`);
    const lexical = jaccardSimilarity(incomingTokens, existingTokens);
    const sameCategoryBoost = g.category === category ? 0.32 : 0;
    const proximityBoost = (1 - dist / maxRadiusMeters) * 0.35;
    const score = Math.min(1, lexical * 0.55 + sameCategoryBoost + proximityBoost);

    if (score >= 0.42) {
      matches.push({
        grievance: g,
        distanceMeters: Math.round(dist),
        similarityScore: Number(score.toFixed(2)),
      });
    }
  }

  return matches.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 3);
}
