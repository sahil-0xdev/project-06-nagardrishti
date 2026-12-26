import { ROUTE_COLORS } from '../i18n/translations';
import type {
  CityDataset,
  CityOptimizationSummary,
  HotspotCluster,
  LatLng,
  RouteStop,
  SmartBin,
  TruckRoutePlan,
} from '../types/civic';
import { buildSmoothRouteGeometry, estimateRoadKm } from './geo';

interface CandidateTask {
  id: string;
  kind: 'bin' | 'hotspot';
  label: string;
  coords: LatLng;
  demandKg: number;
  priority: number; // higher = more urgent
  refId: string;
}

const AVG_TRUCK_SPEED_KMPH = 22;
const STOP_SERVICE_MINUTES = 6;
const CO2_KG_PER_KM = 0.72; // municipal compactor truck baseline
const FUEL_INR_PER_KM = 18.5; // blended CNG/Diesel operational cost in UP

function pathDistanceKm(origin: LatLng, tasks: CandidateTask[], destination: LatLng): number {
  if (tasks.length === 0) return estimateRoadKm(origin, destination);
  let dist = estimateRoadKm(origin, tasks[0].coords);
  for (let i = 0; i < tasks.length - 1; i++) {
    dist += estimateRoadKm(tasks[i].coords, tasks[i + 1].coords);
  }
  dist += estimateRoadKm(tasks[tasks.length - 1].coords, destination);
  return dist;
}

function sameStopSet(a: CandidateTask[], b: CandidateTask[]): boolean {
  if (a.length !== b.length) return false;
  const ids = new Set(a.map((task) => task.id));
  return ids.size === a.length && b.every((task) => ids.has(task.id));
}

/**
 * Nearest-Neighbor route construction followed by exhaustive 2-opt local search
 * to eliminate crossing edges and minimize total urban travel distance.
 */
function solveSingleTruckRoute(
  origin: LatLng,
  tasks: CandidateTask[],
  destination: LatLng,
): { ordered: CandidateTask[]; swaps: number } {
  if (tasks.length <= 1) return { ordered: [...tasks], swaps: 0 };

  // Nearest-neighbor seed
  const remaining = [...tasks];
  const ordered: CandidateTask[] = [];
  let cursor = origin;
  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let i = 0; i < remaining.length; i++) {
      const dist = estimateRoadKm(cursor, remaining[i].coords);
      // Slight urgency bias so critical hotspots aren't deferred unnecessarily
      const urgencyWeight = 1 - Math.min(0.28, remaining[i].priority / 360);
      const score = dist * urgencyWeight;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    ordered.push(picked);
    cursor = picked.coords;
  }

  // 2-opt edge-swap refinement
  let swaps = 0;
  let improved = true;
  let guard = 0;
  let bestDist = pathDistanceKm(origin, ordered, destination);

  while (improved && guard < 80) {
    improved = false;
    guard++;
    for (let i = 0; i < ordered.length - 1; i++) {
      for (let k = i + 1; k < ordered.length; k++) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, k + 1).reverse(),
          ...ordered.slice(k + 1),
        ];
        const candDist = pathDistanceKm(origin, candidate, destination);
        if (candDist + 0.01 < bestDist) {
          ordered.splice(0, ordered.length, ...candidate);
          bestDist = candDist;
          swaps++;
          improved = true;
        }
      }
    }
  }

  return { ordered, swaps };
}

/**
 * Computes a full multi-truck capacity-aware Vehicle Routing Problem (VRP) plan
 * over high-fill IoT bins and DBSCAN-detected grievance hotspots.
 * Compares baseline and optimized route orderings over the same assigned stops.
 */
export function optimizeCityWasteRoutes(
  city: CityDataset,
  bins: SmartBin[],
  hotspots: HotspotCluster[],
  binThresholdPercent = 55,
): CityOptimizationSummary {
  const t0 = performance.now();

  const tasks: CandidateTask[] = [];

  for (const bin of bins) {
    if (bin.fillPercent >= binThresholdPercent) {
      tasks.push({
        id: `task-bin-${bin.id}`,
        kind: 'bin',
        label: `${bin.code} · ${bin.locationName} (${bin.fillPercent}%)`,
        coords: bin.coords,
        demandKg: Math.round((bin.fillPercent / 100) * bin.capacityKg),
        priority: bin.fillPercent,
        refId: bin.id,
      });
    }
  }

  for (const hs of hotspots) {
    if (hs.totalEstimatedKg > 0 || hs.dominantCategory === 'waste' || hs.dominantCategory === 'drainage') {
      tasks.push({
        id: `task-hs-${hs.id}`,
        kind: 'hotspot',
        label: `${hs.label} (${hs.reportCount} reports)`,
        coords: hs.centroid,
        demandKg: Math.max(120, Math.min(750, hs.totalEstimatedKg)),
        priority: hs.priorityScore,
        refId: hs.id,
      });
    }
  }

  // Assign tasks to fleet vehicles respecting capacity via priority-weighted angle/sweep + load balance
  const depot = city.depots.find((d) => d.type === 'depot') ?? city.depots[0];
  const transfer = city.depots.find((d) => d.type === 'transfer_station') ?? depot;

  const assignments = new Map<string, CandidateTask[]>();
  const loads = new Map<string, number>();

  for (const truck of city.fleet) {
    assignments.set(truck.id, []);
    loads.set(truck.id, 0);
  }

  // Polar sweep around depot partitions tasks spatially across trucks for clean non-overlapping sectors
  const sortedByAngle = [...tasks].sort((a, b) => {
    const angA = Math.atan2(a.coords.lng - depot.coords.lng, a.coords.lat - depot.coords.lat);
    const angB = Math.atan2(b.coords.lng - depot.coords.lng, b.coords.lat - depot.coords.lat);
    return angA - angB;
  });

  const fleetCount = city.fleet.length;
  const targetPerTruck = Math.ceil(sortedByAngle.length / Math.max(1, fleetCount));

  sortedByAngle.forEach((task, idx) => {
    const preferredIdx = Math.min(fleetCount - 1, Math.floor(idx / Math.max(1, targetPerTruck)));
    let chosenTruck = city.fleet[preferredIdx];
    const currLoad = loads.get(chosenTruck.id) ?? 0;
    if (currLoad + task.demandKg > chosenTruck.capacityKg) {
      // Spillover to least loaded truck with capacity
      const fallback = [...city.fleet].sort(
        (a, b) => (loads.get(a.id) ?? 0) - (loads.get(b.id) ?? 0),
      )[0];
      chosenTruck = fallback;
    }
    assignments.get(chosenTruck.id)?.push(task);
    loads.set(chosenTruck.id, (loads.get(chosenTruck.id) ?? 0) + task.demandKg);
  });

  let totalBaselineKm = 0;
  let totalOptimizedKm = 0;
  let totalSwaps = 0;
  let servicedStops = 0;

  const routes: TruckRoutePlan[] = city.fleet.map((truck, idx) => {
    const assigned = assignments.get(truck.id) ?? [];
    // Keep the stop assignment fixed so baseline and optimized distances are comparable.
    const naiveList = [...assigned].sort((a, b) => a.id.localeCompare(b.id));
    const baselineDist = pathDistanceKm(depot.coords, naiveList, transfer.coords);

    const solution = solveSingleTruckRoute(depot.coords, assigned, transfer.coords);
    const stopSetMatched = sameStopSet(naiveList, solution.ordered);
    const solutionDist = pathDistanceKm(depot.coords, solution.ordered, transfer.coords);
    const useSolution = stopSetMatched && solutionDist <= baselineDist;
    const ordered = useSolution ? solution.ordered : naiveList;
    const swaps = useSolution ? solution.swaps : 0;
    totalSwaps += swaps;
    servicedStops += ordered.length;

    const optimizedDist = pathDistanceKm(depot.coords, ordered, transfer.coords);
    const savedKm = Math.max(0, baselineDist - optimizedDist);

    const stops: RouteStop[] = [];
    let cumLoad = 0;
    let cumMinutes = 0;
    let prevPos = depot.coords;

    stops.push({
      id: `${truck.id}-start`,
      kind: 'depot',
      label: depot.name,
      coords: depot.coords,
      demandKg: 0,
      priority: 0,
      etaMinutes: 0,
      cumulativeLoadKg: 0,
    });

    for (const task of ordered) {
      const legKm = estimateRoadKm(prevPos, task.coords);
      cumMinutes += (legKm / AVG_TRUCK_SPEED_KMPH) * 60 + STOP_SERVICE_MINUTES;
      cumLoad += task.demandKg;
      stops.push({
        id: task.id,
        kind: task.kind,
        label: task.label,
        coords: task.coords,
        demandKg: task.demandKg,
        priority: task.priority,
        refId: task.refId,
        etaMinutes: Math.round(cumMinutes),
        cumulativeLoadKg: cumLoad,
      });
      prevPos = task.coords;
    }

    const finalLegKm = estimateRoadKm(prevPos, transfer.coords);
    cumMinutes += (finalLegKm / AVG_TRUCK_SPEED_KMPH) * 60;
    stops.push({
      id: `${truck.id}-end`,
      kind: 'transfer',
      label: transfer.name,
      coords: transfer.coords,
      demandKg: 0,
      priority: 0,
      etaMinutes: Math.round(cumMinutes),
      cumulativeLoadKg: cumLoad,
    });

    const { geometry, cumDistKm } = buildSmoothRouteGeometry(stops.map((s) => s.coords));
    totalBaselineKm += baselineDist;
    totalOptimizedKm += optimizedDist;

    const fuelMultiplier = truck.fuelType === 'EV' ? 0.35 : truck.fuelType === 'CNG' ? 0.72 : 1;
    const co2SavedKg = Number((savedKm * CO2_KG_PER_KM * fuelMultiplier).toFixed(2));
    const fuelSavedInr = Math.round(savedKm * FUEL_INR_PER_KM * fuelMultiplier);

    return {
      truck,
      color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
      stops,
      baselineDistanceKm: Number(baselineDist.toFixed(2)),
      optimizedDistanceKm: Number(optimizedDist.toFixed(2)),
      stopSetMatched,
      distanceSavedKm: Number(savedKm.toFixed(2)),
      distanceSavedPercent:
        baselineDist > 0 ? Math.round((savedKm / baselineDist) * 100) : 0,
      totalLoadKg: cumLoad,
      utilizationPercent: Math.min(100, Math.round((cumLoad / truck.capacityKg) * 100)),
      estimatedMinutes: Math.round(cumMinutes),
      co2SavedKg,
      fuelSavedInr,
      geometry,
      waypointsCumDistKm: cumDistKm,
    };
  });

  const totalSavedKm = Math.max(0, totalBaselineKm - totalOptimizedKm);
  const totalCo2SavedKg = routes.reduce((acc, r) => acc + r.co2SavedKg, 0);
  const totalFuelSavedInr = routes.reduce((acc, r) => acc + r.fuelSavedInr, 0);
  const runtimeMs = Math.max(0.4, performance.now() - t0);

  return {
    cityId: city.id,
    routes,
    totalBaselineKm: Number(totalBaselineKm.toFixed(2)),
    totalOptimizedKm: Number(totalOptimizedKm.toFixed(2)),
    totalSavedKm: Number(totalSavedKm.toFixed(2)),
    totalSavedPercent:
      totalBaselineKm > 0 ? Math.round((totalSavedKm / totalBaselineKm) * 100) : 0,
    totalCo2SavedKg: Number(totalCo2SavedKg.toFixed(2)),
    totalFuelSavedInr: Math.round(totalFuelSavedInr),
    servicedStops,
    solverRuntimeMs: Number(runtimeMs.toFixed(2)),
    twoOptSwaps: totalSwaps,
  };
}
