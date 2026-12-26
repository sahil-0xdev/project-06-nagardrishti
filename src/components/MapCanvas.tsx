import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { samplePolyline } from '../algorithms/geo';
import { CATEGORY_COLORS, SEVERITY_COLORS, translations } from '../i18n/translations';
import type {
  CityDataset,
  CityOptimizationSummary,
  Grievance,
  HotspotCluster,
  Language,
  LatLng,
  SimulationState,
  SmartBin,
} from '../types/civic';
import type { MapLayerVisibility } from './OverviewSidebar';

import type { PredictiveRiskZone } from '../types/civic';

interface MapCanvasProps {
  city: CityDataset;
  darkMode: boolean;
  lang: Language;
  grievances: Grievance[];
  bins: SmartBin[];
  hotspots: HotspotCluster[];
  optimization: CityOptimizationSummary;
  layers: MapLayerVisibility;
  sim: SimulationState;
  focusTarget: { coords: LatLng; zoom?: number; key: number } | null;
  pickMode: boolean;
  pickedCoords: LatLng | null;
  onMapPick: (coords: LatLng) => void;
  sidebarOpen: boolean;
  riskZones?: PredictiveRiskZone[];
}

const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function MapCanvas({
  city,
  darkMode,
  lang,
  grievances,
  bins,
  hotspots,
  optimization,
  layers,
  sim,
  focusTarget,
  pickMode,
  pickedCoords,
  onMapPick,
  sidebarOpen,
  riskZones = [],
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const staticGroupRef = useRef<L.LayerGroup | null>(null);
  const routeGroupRef = useRef<L.LayerGroup | null>(null);
  const truckMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const droneMarkerRef = useRef<L.Marker | null>(null);
  const pickMarkerRef = useRef<L.Marker | null>(null);
  const onMapPickRef = useRef(onMapPick);
  const pickModeRef = useRef(pickMode);

  onMapPickRef.current = onMapPick;
  pickModeRef.current = pickMode;

  const t = translations[lang];

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [city.center.lat, city.center.lng],
      zoom: city.zoom,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const tiles = L.tileLayer(OSM_TILES, {
      attribution: TILE_ATTR,
      maxZoom: 19,
    }).addTo(map);

    staticGroupRef.current = L.layerGroup().addTo(map);
    routeGroupRef.current = L.layerGroup().addTo(map);
    tileRef.current = tiles;
    mapRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onMapPickRef.current({ lat: Number(e.latlng.lat.toFixed(5)), lng: Number(e.latlng.lng.toFixed(5)) });
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      truckMarkersRef.current.clear();
      droneMarkerRef.current = null;
      pickMarkerRef.current = null;
    };
  }, []);

  // Re-measure Leaflet canvas whenever sidebar opens or closes
  useEffect(() => {
    if (!mapRef.current) return;
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 260);
    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  // Re-center map when city changes
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.flyTo([city.center.lat, city.center.lng], city.zoom, { duration: 0.9 });
  }, [city.id]);

  // Fly to focused hotspot or grievance
  useEffect(() => {
    if (!mapRef.current || !focusTarget) return;
    mapRef.current.flyTo(
      [focusTarget.coords.lat, focusTarget.coords.lng],
      focusTarget.zoom ?? 15,
      { duration: 0.7 },
    );
  }, [focusTarget]);

  // Render static GIS layers (depots, hotspots, smart bins, grievances)
  useEffect(() => {
    const group = staticGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Ward centers (light labels for GIS context)
    for (const w of city.wards) {
      const marker = L.circleMarker([w.center.lat, w.center.lng], {
        radius: 4, color: '#0755B5', weight: 1.5, fillColor: '#ffffff', fillOpacity: 1,
      }).bindTooltip(lang === 'hi' ? w.nameHi : w.name, { direction: 'top', offset: [0,-4] });
      marker.addTo(group);
    }

    // Depots & Transfer stations
    for (const d of city.depots) {
      const icon = L.divIcon({
        className: 'nd-map-pin',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:26px;height:26px;border-radius:8px;background:${
          d.type === 'depot' ? '#0f172a' : '#1e293b'
        };border:2px solid ${
          d.type === 'depot' ? '#10b981' : '#38bdf8'
        };display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;box-shadow:0 4px 12px rgba(0,0,0,0.45)">${
          d.type === 'depot' ? 'D' : 'T'
        }</div>`,
      });
      L.marker([d.coords.lat, d.coords.lng], { icon })
        .bindPopup(
          `<div style="padding:10px 12px;">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${
              d.type === 'depot' ? '#34d399' : '#38bdf8'
            }">${d.type === 'depot' ? 'Fleet Depot' : 'Processing Plant'}</div>
            <div style="font-size:12px;font-weight:600;margin-top:2px;">${escapeHtml(d.name)}</div>
          </div>`,
        )
        .addTo(group);
    }

    // DBSCAN Hotspots
    if (layers.hotspots) {
      for (const hs of hotspots) {
        const col = hs.priorityScore >= 75 ? '#ef4444' : hs.priorityScore >= 55 ? '#E6B332' : '#38bdf8';
        L.circle([hs.centroid.lat, hs.centroid.lng], {
          radius: hs.radiusMeters,
          color: col,
          weight: 2,
          dashArray: '6 4',
          fillColor: col,
          fillOpacity: darkMode ? 0.17 : 0.14,
        })
          .bindPopup(
            `<div style="padding:10px 12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span style="font-size:10px;font-weight:700;color:${col};text-transform:uppercase;">DBSCAN Hotspot</span>
                <span style="font-size:10px;font-weight:700;background:${col}22;color:${col};padding:1px 6px;border-radius:99px;">${hs.priorityScore}/100</span>
              </div>
              <div style="font-size:13px;font-weight:700;margin-top:3px;">${escapeHtml(hs.label)}</div>
              <div style="font-size:11px;margin-top:6px;opacity:0.85;line-height:1.5;">
                Reports: <b>${hs.reportCount}</b> · Avg Severity: <b>P${hs.avgSeverity}</b><br/>
                Est. Load: <b>~${hs.totalEstimatedKg} kg</b> · SLA Risk: <b>${hs.slaAtRiskCount}</b>
              </div>
            </div>`,
          )
          .addTo(group);
      }
    }

    // Predictive risk zones (future 24-72h)
    if (layers.riskZones && riskZones.length > 0) {
      const riskColor: Record<string, string> = { low: '#10b981', medium: '#E6B332', high: '#f97316', critical: '#ef4444' };
      for (const rz of riskZones) {
        const col = riskColor[rz.riskLevel] || '#E6B332';
        L.circle([rz.centroid.lat, rz.centroid.lng], {
          radius: rz.radiusMeters,
          color: col,
          weight: 2,
          dashArray: '2 6',
          fillColor: col,
          fillOpacity: darkMode ? 0.08 : 0.06,
        })
          .bindPopup(
            `<div style="padding:10px 12px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span style="font-size:10px;font-weight:700;color:${col};text-transform:uppercase;">AI Risk Forecast</span>
                <span style="font-size:10px;font-weight:700;background:${col}22;color:${col};padding:1px 6px;border-radius:99px;">${rz.riskLevel.toUpperCase()} ${rz.riskScore}/100</span>
              </div>
              <div style="font-size:13px;font-weight:700;margin-top:3px;">${escapeHtml(rz.wardName)}</div>
              <div style="font-size:11px;margin-top:6px;opacity:0.9;line-height:1.5;">
                Predicted: <b>${escapeHtml(rz.predictedIssue)}</b> · Window: <b>next ${rz.windowHours}h</b><br/>
                Probability: <b>${Math.round(rz.probability*100)}%</b> · Expected complaints: <b>~${rz.expectedComplaints}</b>
              </div>
              <div style="font-size:10px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.2);line-height:1.5;">
                <b>Action:</b> ${escapeHtml(rz.recommendedAction)}
              </div>
            </div>`,
          )
          .addTo(group);
      }
    }

    // IoT Smart Bins
    if (layers.bins) {
      for (const bin of bins) {
        const fillCol = bin.fillPercent >= 85 ? '#ef4444' : bin.fillPercent >= 65 ? '#E6B332' : '#10b981';
        const icon = L.divIcon({
          className: 'nd-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="position:relative;width:24px;height:24px;border-radius:6px;background:#0f172a;border:2px solid ${fillCol};display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;color:${fillCol};box-shadow:0 3px 10px rgba(0,0,0,0.4);">${bin.fillPercent}%</div>`,
        });
        L.marker([bin.coords.lat, bin.coords.lng], { icon })
          .bindPopup(
            `<div style="padding:10px 12px;">
              <div style="font-size:10px;font-weight:700;color:${fillCol};text-transform:uppercase;">IoT Smart Bin · ${escapeHtml(bin.code)}</div>
              <div style="font-size:12px;font-weight:700;margin-top:2px;">${escapeHtml(bin.locationName)}</div>
              <div style="margin-top:6px;height:6px;border-radius:99px;background:#334155;overflow:hidden;">
                <div style="height:100%;width:${bin.fillPercent}%;background:${fillCol};"></div>
              </div>
              <div style="font-size:11px;margin-top:6px;opacity:0.85;">
                Fill: <b>${bin.fillPercent}%</b> (${Math.round((bin.fillPercent / 100) * bin.capacityKg)}/${bin.capacityKg} kg)<br/>
                Temp: <b>${bin.temperatureC}°C</b> · Battery: <b>${bin.batteryPercent}%</b><br/>
                Type: <b>${bin.wasteType}</b> · Last emptied: ${bin.lastEmptiedHoursAgo}h ago
              </div>
            </div>`,
          )
          .addTo(group);
      }
    }

    // Citizen Grievances
    if (layers.grievances) {
      for (const g of grievances) {
        const col = g.status === 'resolved' ? '#10b981' : SEVERITY_COLORS[g.severity];
        const catCol = CATEGORY_COLORS[g.category];
        const ringHtml =
          g.severity >= 5 && g.status !== 'resolved'
            ? `<span class="nd-pulse" style="position:absolute;inset:-4px;border-radius:9999px;border:2px solid ${col};"></span>`
            : '';
        const icon = L.divIcon({
          className: 'nd-map-pin',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `<div style="position:relative;width:16px;height:16px;border-radius:9999px;background:${col};border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);">${ringHtml}</div>`,
        });

        const photoHtml = g.photoDataUrl
          ? `<img src="${g.photoDataUrl}" alt="Evidence" style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin-top:6px;" />`
          : '';

        L.marker([g.coords.lat, g.coords.lng], { icon })
          .bindPopup(
            `<div style="padding:10px 12px;max-width:250px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:10px;font-weight:700;color:${catCol};text-transform:uppercase;">${escapeHtml(t.categories[g.category])}</span>
                <span style="font-size:9px;font-weight:700;background:${col};color:#fff;padding:1px 6px;border-radius:4px;">P${g.severity} · ${escapeHtml(t.statuses[g.status])}</span>
              </div>
              <div style="font-size:12px;font-weight:700;margin-top:4px;line-height:1.3;">${escapeHtml(g.title)}</div>
              <div style="font-size:11px;margin-top:4px;opacity:0.8;line-height:1.4;">${escapeHtml(g.description)}</div>
              ${photoHtml}
              <div style="font-size:10px;margin-top:6px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.2);opacity:0.75;">
                ${escapeHtml(g.ticketCode)} · ${escapeHtml(g.locationHint)} · 👍 ${g.upvotes}<br/>
                SHA-256: <span style="font-family:monospace;">${escapeHtml(g.auditHash.slice(0, 12))}…</span>
              </div>
            </div>`,
          )
          .addTo(group);
      }
    }
  }, [city, grievances, bins, hotspots, layers.hotspots, layers.bins, layers.grievances, layers.riskZones, darkMode, lang, riskZones]);

  // Render optimized 2-opt route polylines
  useEffect(() => {
    const routeGroup = routeGroupRef.current;
    const map = mapRef.current;
    if (!routeGroup || !map) return;
    routeGroup.clearLayers();

    if (!layers.routes) {
      truckMarkersRef.current.forEach((m) => map.removeLayer(m));
      truckMarkersRef.current.clear();
      return;
    }

    const activeTruckIds = new Set<string>();
    for (const r of optimization.routes) {
      activeTruckIds.add(r.truck.id);
      if (r.geometry.length < 2) continue;

      L.polyline(
        r.geometry.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: r.color,
          weight: 4,
          opacity: 0.85,
          dashArray: r.truck.fuelType === 'EV' ? '8 6' : undefined,
        },
      )
        .bindPopup(
          `<div style="padding:10px 12px;">
            <div style="font-size:10px;font-weight:700;color:${r.color};text-transform:uppercase;">${escapeHtml(r.truck.callsign)} · ${r.truck.fuelType}</div>
            <div style="font-size:12px;font-weight:700;margin-top:2px;">Driver: ${escapeHtml(r.truck.driverName)}</div>
            <div style="font-size:11px;margin-top:5px;opacity:0.88;">
              2-Opt Dist: <b>${r.optimizedDistanceKm} km</b> (saved ${r.distanceSavedKm} km / ${r.distanceSavedPercent}%)<br/>
              Load: <b>${r.totalLoadKg}/${r.truck.capacityKg} kg</b> (${r.utilizationPercent}%)<br/>
              CO₂ Saved: <b>${r.co2SavedKg} kg</b>
            </div>
          </div>`,
        )
        .addTo(routeGroup);
    }

    // Remove stale truck markers
    truckMarkersRef.current.forEach((marker, id) => {
      if (!activeTruckIds.has(id)) {
        map.removeLayer(marker);
        truckMarkersRef.current.delete(id);
      }
    });
  }, [optimization, layers.routes]);

  // Animate truck markers & drone along simulation progress
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (layers.routes) {
      for (const r of optimization.routes) {
        if (r.geometry.length < 2) continue;
        const sampled = samplePolyline(r.geometry, r.waypointsCumDistKm, sim.progress);
        let marker = truckMarkersRef.current.get(r.truck.id);
        if (!marker) {
          const icon = L.divIcon({
            className: 'nd-map-pin',
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            html: `<div style="width:26px;height:26px;border-radius:9999px;background:${r.color};border:2.5px solid #0f172a;display:flex;align-items:center;justify-content:center;color:#0f172a;font-size:11px;font-weight:900;box-shadow:0 0 14px ${r.color}aa;">🚚</div>`,
          });
          marker = L.marker([sampled.pos.lat, sampled.pos.lng], { icon, zIndexOffset: 600 })
            .bindTooltip(`${r.truck.callsign} (${r.truck.fuelType})`, { direction: 'top' })
            .addTo(map);
          truckMarkersRef.current.set(r.truck.id, marker);
        } else {
          marker.setLatLng([sampled.pos.lat, sampled.pos.lng]);
        }
      }
    }

    // Orbiting telemetry drone
    if (layers.drone) {
      const angle = sim.progress * Math.PI * 2;
      const dLat = Math.sin(angle) * city.drone.orbitRadiusDeg * 0.72;
      const dLng = Math.cos(angle) * city.drone.orbitRadiusDeg;
      const pos: [number, number] = [
        city.drone.orbitCenter.lat + dLat,
        city.drone.orbitCenter.lng + dLng,
      ];
      if (!droneMarkerRef.current) {
        const droneIcon = L.divIcon({
          className: 'nd-map-pin',
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          html: `<div style="position:relative;width:28px;height:28px;border-radius:9999px;background:#0ea5e925;border:2px solid #38bdf8;display:flex;align-items:center;justify-content:center;color:#38bdf8;font-size:13px;box-shadow:0 0 16px rgba(56,189,248,0.55);">
            <span class="nd-pulse" style="position:absolute;inset:-4px;border-radius:9999px;border:1.5px solid #38bdf8;"></span>
            ✦
          </div>`,
        });
        droneMarkerRef.current = L.marker(pos, { icon: droneIcon, zIndexOffset: 700 })
          .bindTooltip(`${city.drone.callsign} · Alt 85m`, { direction: 'top' })
          .addTo(map);
      } else {
        droneMarkerRef.current.setLatLng(pos);
      }
    } else if (droneMarkerRef.current) {
      map.removeLayer(droneMarkerRef.current);
      droneMarkerRef.current = null;
    }
  }, [sim.progress, optimization, layers.routes, layers.drone, city]);

  // Pick-on-map preview pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (pickedCoords && pickMode) {
      if (!pickMarkerRef.current) {
        const icon = L.divIcon({
          className: 'nd-map-pin',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
          html: `<div style="width:22px;height:22px;border-radius:9999px;background:#10b981;border:3px solid #fff;box-shadow:0 0 18px rgba(16,185,129,0.9);"></div>`,
        });
        pickMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], {
          icon,
          zIndexOffset: 900,
        }).addTo(map);
      } else {
        pickMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng]);
      }
    } else if (pickMarkerRef.current) {
      map.removeLayer(pickMarkerRef.current);
      pickMarkerRef.current = null;
    }
  }, [pickedCoords, pickMode]);

  return (
    <div className={`relative h-full w-full ${pickMode ? 'pick-cursor' : ''}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Pick-on-map banner */}
      {pickMode && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-[450] w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-full bg-[#E6B332] px-4 py-1.5 text-center text-xs font-semibold text-[#202938] shadow-lg sm:top-3">
          {t.pickOnMapHint}
        </div>
      )}

      {/* Floating Legend */}
      <div
        className={`absolute bottom-6 left-3 z-[400] flex max-w-[calc(100%-150px)] flex-col gap-1 rounded-xl border border-[#E4E8ED] bg-white/95 p-2 text-[9px] text-[#202938] shadow-lg backdrop-blur-md sm:bottom-3 sm:max-w-none sm:gap-1.5 sm:p-2.5 sm:text-[10px] ${
          sidebarOpen ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="font-semibold uppercase tracking-wider text-[#737D89]">
          {lang === 'hi' ? `${city.nameHi} GIS संकेत` : `${city.name} GIS Legend`}
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />{' '}
            {lang === 'hi' ? 'P5 गंभीर' : 'P5 Critical'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />{' '}
            {lang === 'hi' ? 'P4 उच्च' : 'P4 High'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#123B65]" />{' '}
            {lang === 'hi' ? 'हल' : 'Resolved'}
          </span>
        </div>
        <div className="hidden items-center gap-3 sm:flex">
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-slate-900 text-[8px] font-bold text-[#42B86A] ring-1 ring-[#123B65]">
              D
            </span>
            {lang === 'hi' ? 'डिपो' : 'Depot'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded bg-slate-900 text-[8px] font-bold text-sky-400 ring-1 ring-sky-500">
              T
            </span>
            {lang === 'hi' ? 'संयंत्र' : 'Plant'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="text-sky-400">✦</span> {city.drone.callsign}
          </span>
        </div>
      </div>

      {/* Live Drone Telemetry Pill */}
      {layers.drone && (
        <div className="absolute right-3 top-3 z-[400] hidden items-center gap-2 rounded-xl border border-sky-500/35 bg-slate-950/85 px-3 py-1.5 text-[11px] text-slate-200 shadow-lg backdrop-blur-md md:flex">
          <span className="h-2 w-2 rounded-full bg-sky-400" />
          <span className="font-mono font-semibold text-sky-300">{city.drone.callsign}</span>
          <span className="text-slate-400">|</span>
          <span>85m AGL</span>
          <span className="text-slate-400">|</span>
          <span className="text-[#8fd3b0]">Bat 79%</span>
        </div>
      )}
    </div>
  );
}
