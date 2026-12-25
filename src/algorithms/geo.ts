import type { LatLng } from '../types/civic';

const EARTH_RADIUS_M = 6_371_000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Great-circle Haversine distance in meters between two WGS84 coordinates.
 */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function haversineKm(a: LatLng, b: LatLng): number {
  return haversineMeters(a, b) / 1000;
}

/**
 * Road-network detour multiplier for urban tier-2/tier-3 UP road grids.
 */
export const URBAN_ROAD_FACTOR = 1.28;

export function estimateRoadKm(a: LatLng, b: LatLng): number {
  return haversineKm(a, b) * URBAN_ROAD_FACTOR;
}

export function computeCentroid(points: LatLng[]): LatLng {
  if (points.length === 0) return { lat: 0, lng: 0 };
  let lat = 0;
  let lng = 0;
  for (const p of points) {
    lat += p.lat;
    lng += p.lng;
  }
  return { lat: lat / points.length, lng: lng / points.length };
}

/**
 * Builds a smooth urban-feeling polyline between consecutive stops so simulated
 * trucks travel realistically without relying on rate-limited external routing APIs.
 */
export function buildSmoothRouteGeometry(stops: LatLng[]): {
  geometry: LatLng[];
  cumDistKm: number[];
} {
  if (stops.length < 2) {
    return { geometry: stops, cumDistKm: stops.map(() => 0) };
  }

  const geometry: LatLng[] = [];
  const cumDistKm: number[] = [];
  let total = 0;

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    // Deterministic slight orthogonal bend to reflect arterial road geometry
    const mid: LatLng =
      i % 2 === 0
        ? { lat: a.lat + (b.lat - a.lat) * 0.52, lng: a.lng + (b.lng - a.lng) * 0.36 }
        : { lat: a.lat + (b.lat - a.lat) * 0.38, lng: a.lng + (b.lng - a.lng) * 0.62 };

    const segPoints = [a, mid, b];
    const stepsPerHalf = 5;
    for (let s = 0; s < segPoints.length - 1; s++) {
      const p0 = segPoints[s];
      const p1 = segPoints[s + 1];
      for (let k = 0; k < stepsPerHalf; k++) {
        const t = k / stepsPerHalf;
        const pt: LatLng = {
          lat: p0.lat + (p1.lat - p0.lat) * t,
          lng: p0.lng + (p1.lng - p0.lng) * t,
        };
        if (geometry.length > 0) {
          total += haversineKm(geometry[geometry.length - 1], pt);
        }
        geometry.push(pt);
        cumDistKm.push(total);
      }
    }
  }

  const last = stops[stops.length - 1];
  if (geometry.length > 0) {
    total += haversineKm(geometry[geometry.length - 1], last);
  }
  geometry.push(last);
  cumDistKm.push(total);

  return { geometry, cumDistKm };
}

/**
 * Samples a coordinate along a precomputed polyline for fractional progress [0, 1].
 */
export function samplePolyline(
  geometry: LatLng[],
  cumDistKm: number[],
  progress: number,
): { pos: LatLng; headingDeg: number } {
  if (geometry.length === 0) return { pos: { lat: 0, lng: 0 }, headingDeg: 0 };
  if (geometry.length === 1) return { pos: geometry[0], headingDeg: 0 };

  const totalDist = cumDistKm[cumDistKm.length - 1] || 1;
  const clamped = Math.max(0, Math.min(1, progress));
  const targetDist = clamped * totalDist;

  let idx = 0;
  while (idx < cumDistKm.length - 2 && cumDistKm[idx + 1] < targetDist) {
    idx++;
  }

  const d0 = cumDistKm[idx];
  const d1 = cumDistKm[idx + 1];
  const segLen = Math.max(1e-6, d1 - d0);
  const t = Math.max(0, Math.min(1, (targetDist - d0) / segLen));

  const p0 = geometry[idx];
  const p1 = geometry[idx + 1];
  const pos: LatLng = {
    lat: p0.lat + (p1.lat - p0.lat) * t,
    lng: p0.lng + (p1.lng - p0.lng) * t,
  };
  const headingDeg = (Math.atan2(p1.lng - p0.lng, p1.lat - p0.lat) * 180) / Math.PI;
  return { pos, headingDeg };
}

export function formatRelativeHours(isoString: string, lang: 'en' | 'hi'): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoString).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return lang === 'hi' ? `${mins} मिनट पहले` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return lang === 'hi' ? `${hrs} घंटे पहले` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return lang === 'hi' ? `${days} दिन पहले` : `${days}d ago`;
}

export function isSlaBreachedOrAtRisk(createdAtIso: string, slaHours: number): boolean {
  const elapsedHours = (Date.now() - new Date(createdAtIso).getTime()) / 3_600_000;
  return elapsedHours >= slaHours * 0.75;
}
