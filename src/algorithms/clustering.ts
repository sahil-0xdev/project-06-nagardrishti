import type { Grievance, GrievanceCategory, HotspotCluster, Ward } from '../types/civic';
import { computeCentroid, haversineMeters, isSlaBreachedOrAtRisk } from './geo';

const CATEGORY_ESTIMATED_KG: Record<GrievanceCategory, number> = {
  waste: 280,
  drainage: 140,
  waterlogging: 90,
  pothole: 60,
  air_dust: 50,
  streetlight: 0,
};

/**
 * Spatial DBSCAN clustering over active (non-resolved) civic grievances using
 * Haversine distance. Produces ranked HotspotCluster records with a composite
 * priority index combining report density, severity, upvotes, and SLA pressure.
 */
export function detectHotspotClusters(
  grievances: Grievance[],
  wards: Ward[],
  epsMeters = 680,
  minPts = 2,
): HotspotCluster[] {
  const active = grievances.filter((g) => g.status !== 'resolved');
  const n = active.length;
  if (n === 0) return [];

  const visited = new Uint8Array(n);
  const clusterIndex = new Int32Array(n).fill(-1);
  let currentCluster = 0;

  const regionQuery = (idx: number): number[] => {
    const neighbors: number[] = [];
    const target = active[idx].coords;
    for (let j = 0; j < n; j++) {
      if (haversineMeters(target, active[j].coords) <= epsMeters) {
        neighbors.push(j);
      }
    }
    return neighbors;
  };

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    visited[i] = 1;
    const neighbors = regionQuery(i);
    if (neighbors.length < minPts) continue;

    clusterIndex[i] = currentCluster;
    const queue = [...neighbors];
    const seenInQueue = new Set(neighbors);

    while (queue.length > 0) {
      const qIdx = queue.shift()!;
      if (!visited[qIdx]) {
        visited[qIdx] = 1;
        const qNeighbors = regionQuery(qIdx);
        if (qNeighbors.length >= minPts) {
          for (const nb of qNeighbors) {
            if (!seenInQueue.has(nb)) {
              seenInQueue.add(nb);
              queue.push(nb);
            }
          }
        }
      }
      if (clusterIndex[qIdx] === -1) {
        clusterIndex[qIdx] = currentCluster;
      }
    }
    currentCluster++;
  }

  // Group points by cluster id
  const groups = new Map<number, Grievance[]>();
  for (let i = 0; i < n; i++) {
    const cid = clusterIndex[i];
    if (cid === -1) continue;
    const arr = groups.get(cid) ?? [];
    arr.push(active[i]);
    groups.set(cid, arr);
  }

  const clusters: HotspotCluster[] = [];
  for (const [cid, members] of groups.entries()) {
    const centroid = computeCentroid(members.map((m) => m.coords));
    let maxDist = 180;
    let severitySum = 0;
    let upvoteSum = 0;
    let slaAtRiskCount = 0;
    let estimatedKg = 0;

    const catCounts = new Map<GrievanceCategory, number>();
    const wardCounts = new Map<string, number>();

    for (const m of members) {
      const d = haversineMeters(centroid, m.coords);
      if (d > maxDist) maxDist = d;
      severitySum += m.severity;
      upvoteSum += m.upvotes;
      if (isSlaBreachedOrAtRisk(m.createdAt, m.slaHours)) slaAtRiskCount++;
      estimatedKg += CATEGORY_ESTIMATED_KG[m.category] * (0.7 + m.severity * 0.16);
      catCounts.set(m.category, (catCounts.get(m.category) ?? 0) + 1);
      wardCounts.set(m.wardId, (wardCounts.get(m.wardId) ?? 0) + 1);
    }

    const dominantCategory = [...catCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const wardId = [...wardCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const wardName = wards.find((w) => w.id === wardId)?.name ?? 'Central Zone';

    const avgSeverity = severitySum / members.length;
    // Composite priority score in [0, 100]
    const densityComponent = Math.min(35, Math.log2(1 + members.length) * 16);
    const severityComponent = (avgSeverity / 5) * 35;
    const slaComponent = Math.min(20, (slaAtRiskCount / members.length) * 20);
    const crowdComponent = Math.min(10, Math.log10(1 + upvoteSum) * 6);
    const priorityScore = Math.round(
      Math.min(100, densityComponent + severityComponent + slaComponent + crowdComponent),
    );

    clusters.push({
      id: `CL-${cid + 1}`,
      label: `${wardName} Hotspot #${cid + 1}`,
      wardId,
      centroid,
      radiusMeters: Math.round(Math.min(620, maxDist + 110)),
      grievanceIds: members.map((m) => m.id),
      reportCount: members.length,
      avgSeverity: Number(avgSeverity.toFixed(1)),
      priorityScore,
      dominantCategory,
      totalEstimatedKg: Math.round(estimatedKg),
      slaAtRiskCount,
    });
  }

  return clusters.sort((a, b) => b.priorityScore - a.priorityScore);
}
