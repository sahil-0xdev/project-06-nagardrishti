import type {
  CityDataset,
  CityRiskForecast,
  Grievance,
  GrievanceCategory,
  HotspotCluster,
  PredictiveRiskZone,
  RiskLevel,
} from '../types/civic';
// (centroid computed upstream for hotspots)

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function levelFromScore(score: number): RiskLevel {
  if (score >= 78) return 'critical';
  if (score >= 58) return 'high';
  if (score >= 38) return 'medium';
  return 'low';
}

function pickPredictedIssue(
  dominant: GrievanceCategory,
  rainfallMm24h: number,
): GrievanceCategory {
  if (rainfallMm24h >= 35 && (dominant === 'drainage' || dominant === 'waterlogging' || dominant === 'waste')) {
    return dominant === 'waste' ? 'waterlogging' : dominant;
  }
  if (rainfallMm24h >= 35) return 'waterlogging';
  return dominant;
}

function actionFor(issue: GrievanceCategory, wardName: string, risk: RiskLevel): { en: string; hi: string } {
  const urgent = risk === 'critical' || risk === 'high';
  const when = urgent ? 'next 6 hours' : 'next 24 hours';
  const whenHi = urgent ? 'अगले 6 घंटों' : 'अगले 24 घंटों';
  switch (issue) {
    case 'waterlogging':
      return {
        en: `Pre-deploy suction pumps and drainage crew to ${wardName} within ${when}; clear choke points before rainfall peak.`,
        hi: `${whenHi} में ${wardName} में सक्शन पंप व ड्रेनेज टीम तैनात करें; बारिश से पहले चोक पॉइंट साफ करें।`,
      };
    case 'drainage':
      return {
        en: `Send desilting team to ${wardName} within ${when}; inspect manholes and open drains.`,
        hi: `${whenHi} में ${wardName} में डिसिल्टिंग टीम भेजें; मैनहोल व खुली नालियों की जांच करें।`,
      };
    case 'waste':
      return {
        en: `Schedule priority pickup in ${wardName} within ${when}; place extra bins near complaint cluster.`,
        hi: `${whenHi} में ${wardName} में प्राथमिकता कचरा पिकअप कराएं; क्लस्टर के पास अतिरिक्त डस्टबिन रखें।`,
      };
    case 'pothole':
      return {
        en: `Dispatch rapid road-repair crew to ${wardName} within ${when}; place caution barricades.`,
        hi: `${whenHi} में ${wardName} में त्वरित सड़क मरम्मत टीम भेजें; सावधानी बैरिकेड लगाएं।`,
      };
    case 'streetlight':
      return {
        en: `Send electrical team to ${wardName} within ${when}; restore lighting before night hours.`,
        hi: `${whenHi} में ${wardName} में इलेक्ट्रिकल टीम भेजें; रात से पहले लाइटें बहाल करें।`,
      };
    case 'air_dust':
      return {
        en: `Deploy water-sprinkling and dust-control in ${wardName} within ${when}; restrict open debris dumping.`,
        hi: `${whenHi} में ${wardName} में पानी छिड़काव व डस्ट कंट्रोल करें; खुले में मलबा डालना रोकें।`,
      };
  }
}

function seeded(cityId: string): number {
  let h = 0;
  for (let i = 0; i < cityId.length; i++) h = (h * 31 + cityId.charCodeAt(i)) >>> 0;
  // deterministic "forecast" per city per day
  const day = Math.floor(Date.now() / 86_400_000);
  return ((h ^ (day * 2654435761)) >>> 0) / 0xffffffff;
}

/**
 * Predictive Civic Intelligence engine (deterministic, offline).
 * Combines rainfall forecast, past complaint density, hotspot severity, drainage condition
 * (proxied by drainage/waterlogging complaint ratio) and recency to forecast 24-72h risk zones.
 */
export function forecastCityRisk(
  city: CityDataset,
  grievances: Grievance[],
  hotspots: HotspotCluster[],
): CityRiskForecast {
  const r = seeded(city.id);
  // Simulated forecast (deterministic): heavier for river/plain cities
  const baseRain = city.id === 'varanasi' || city.id === 'prayagraj' ? 28 : 20;
  const rainfallMm24h = Math.round(baseRain + r * 38); // 20-66mm
  const rainfallMm72h = Math.round(rainfallMm24h * (1.8 + r * 0.8));
  const monsoonFactor = clamp((rainfallMm24h - 10) / 60, 0, 1);

  const active = grievances.filter((g) => g.status !== 'resolved');
  const now = Date.now();
  const zones: PredictiveRiskZone[] = [];

  // Build zones from hotspots (primary signal)
  for (const hs of hotspots) {
    const ward = city.wards.find((w) => w.id === hs.wardId);
    const wardName = ward?.name ?? hs.label;
    const wardComplaints = active.filter((g) => g.wardId === hs.wardId);
    const pastCount = wardComplaints.length;
    const drainageRelated = wardComplaints.filter((g) => g.category === 'drainage' || g.category === 'waterlogging').length;
    const drainageCondition = clamp(drainageRelated / Math.max(1, pastCount), 0, 1); // 1 = poor
    const recentCount = wardComplaints.filter((g) => now - new Date(g.createdAt).getTime() < 72 * 3_600_000).length;
    const recency = clamp(recentCount / Math.max(1, pastCount), 0, 1);

    // Scoring: history 30 + hotspot 25 + rainfall 25 + drainage condition 15 + recency 5
    const historyScore = clamp((pastCount / 8) * 30, 0, 30);
    const hotspotScore = clamp((hs.priorityScore / 100) * 25, 0, 25);
    const rainSensitive = hs.dominantCategory === 'drainage' || hs.dominantCategory === 'waterlogging' || hs.dominantCategory === 'waste';
    const rainfallScore = clamp(monsoonFactor * 25 * (rainSensitive ? 1 : 0.55), 0, 25);
    const drainageScore = clamp(drainageCondition * 15 + (rainSensitive ? 5 : 0), 0, 15);
    const recencyScore = clamp(recency * 10, 0, 10);
    const score = Math.round(clamp(historyScore + hotspotScore + rainfallScore + drainageScore + recencyScore, 8, 99));
    const riskLevel = levelFromScore(score);
    const predictedIssue = pickPredictedIssue(hs.dominantCategory, rainfallMm24h);
    const windowHours = score >= 70 ? 24 : score >= 50 ? 48 : 72;
    const probability = Number(clamp(0.35 + (score / 100) * 0.55 + monsoonFactor * 0.1, 0.2, 0.97).toFixed(2));

    const drivers: string[] = [];
    if (rainfallMm24h >= 35) drivers.push(`Heavy rainfall forecast (${rainfallMm24h}mm/24h)`);
    else drivers.push(`Moderate rainfall forecast (${rainfallMm24h}mm/24h)`);
    drivers.push(`${pastCount} past complaints in ward, ${hs.reportCount} in active hotspot`);
    if (drainageRelated > 0) drivers.push(`Drainage/waterlogging history: ${drainageRelated} cases (poor drainage condition)`);
    drivers.push(`Hotspot priority ${hs.priorityScore}/100, SLA-at-risk ${hs.slaAtRiskCount}`);

    const action = actionFor(predictedIssue, wardName, riskLevel);
    zones.push({
      id: `RZ-${city.id}-${hs.id}`,
      wardId: hs.wardId,
      wardName,
      centroid: hs.centroid,
      radiusMeters: Math.max(320, Math.round(hs.radiusMeters * (1.1 + monsoonFactor * 0.35))),
      riskLevel,
      riskScore: score,
      predictedIssue,
      windowHours,
      probability,
      drivers,
      recommendedAction: action.en,
      recommendedActionHi: action.hi,
      expectedComplaints: Math.max(2, Math.round(hs.reportCount * (0.8 + monsoonFactor * 1.2) + (score >= 70 ? 2 : 0))),
    });
  }

  // Also add ward-level risk for wards with drainage history but no hotspot (emerging risk)
  for (const ward of city.wards) {
    if (zones.some((z) => z.wardId === ward.id)) continue;
    const wardComplaints = active.filter((g) => g.wardId === ward.id);
    const drainageRelated = wardComplaints.filter((g) => g.category === 'drainage' || g.category === 'waterlogging');
    if (drainageRelated.length < 1 && rainfallMm24h < 30) continue;
    const pastCount = wardComplaints.length;
    const drainageCondition = clamp(drainageRelated.length / Math.max(1, pastCount || 1), 0, 1);
    const historyScore = clamp(pastCount * 4, 0, 25);
    const rainScore = clamp(monsoonFactor * 30 * (drainageRelated.length > 0 ? 1 : 0.5), 0, 30);
    const drainScore = clamp(drainageCondition * 25, 0, 25);
    const score = Math.round(clamp(historyScore + rainScore + drainScore + 10, 10, 92));
    if (score < 35) continue;
    const riskLevel = levelFromScore(score);
    const predictedIssue: GrievanceCategory = drainageRelated.length > 0 ? 'waterlogging' : 'drainage';
    const action = actionFor(predictedIssue, ward.name, riskLevel);
    zones.push({
      id: `RZ-${city.id}-${ward.id}`,
      wardId: ward.id,
      wardName: ward.name,
      centroid: ward.center,
      radiusMeters: 420,
      riskLevel,
      riskScore: score,
      predictedIssue,
      windowHours: score >= 70 ? 24 : 48,
      probability: Number(clamp(0.3 + (score / 100) * 0.5, 0.2, 0.95).toFixed(2)),
      drivers: [
        `Rainfall forecast (${rainfallMm24h}mm/24h)`,
        `${pastCount} past complaints, ${drainageRelated.length} drainage/waterlogging cases`,
        'No current hotspot but historical vulnerability detected',
      ],
      recommendedAction: action.en,
      recommendedActionHi: action.hi,
      expectedComplaints: Math.max(1, Math.round(1 + score / 25)),
    });
  }

  zones.sort((a, b) => b.riskScore - a.riskScore);
  const overallScore = zones.length ? Math.round(zones.reduce((s, z) => s + z.riskScore, 0) / zones.length + (zones[0].riskScore - 50) * 0.2) : 20;
  return {
    cityId: city.id,
    generatedAt: new Date().toISOString(),
    rainfallMm24h,
    rainfallMm72h,
    monsoonFactor: Number(monsoonFactor.toFixed(2)),
    zones: zones.slice(0, 6),
    overallRisk: levelFromScore(clamp(overallScore, 0, 100)),
  };
}
