import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster';
import { Download, Layers, Map as MapIcon, RotateCcw } from 'lucide-react';
import mapBg from '../assets/backgrounds/map-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatINR, formatNumber, getPenetrationColor, triggerDownload } from '../services/api';

const TILE_LAYERS = {
  osmDark: {
    label: 'Dark Canvas (CartoDB)',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attr: '&copy; OpenStreetMap &copy; CARTO',
  },
  osm: {
    label: 'OpenStreetMap Standard',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attr: '&copy; OpenStreetMap contributors',
  },
  voyager: {
    label: 'Satellite-Style Voyager',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attr: '&copy; OpenStreetMap &copy; CARTO',
  },
};

export default function GeospatialMap() {
  const [region, setRegion] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [maxPen, setMaxPen] = useState(1.0);
  const [minRevCr, setMinRevCr] = useState(0);
  const [underservedOnly, setUnderservedOnly] = useState(false);
  const [useCluster, setUseCluster] = useState(true);
  const [layerMode, setLayerMode] = useState('territories'); // territories | cities | states
  const [basemap, setBasemap] = useState('osmDark');

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const tileRef = useRef(null);
  const overlayGroupRef = useRef(null);

  const { data, loading, error, refetch } = useApi(
    () =>
      api.getGeospatial({
        region,
        state: stateFilter,
        city: cityFilter,
        max_pen: maxPen < 1.0 ? maxPen : undefined,
        min_rev: minRevCr > 0 ? minRevCr * 1e7 : undefined,
        underserved_only: underservedOnly ? 'true' : undefined,
      }),
    [region, stateFilter, cityFilter, maxPen, minRevCr, underservedOnly]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: [22.5, 79.0],
      zoom: 5,
      minZoom: 4,
      maxZoom: 16,
      zoomControl: true,
    });
    tileRef.current = L.tileLayer(TILE_LAYERS.osmDark.url, {
      attribution: TILE_LAYERS.osmDark.attr,
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
    overlayGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
    }
    const cfg = TILE_LAYERS[basemap] || TILE_LAYERS.osmDark;
    tileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attr,
      maxZoom: 19,
    }).addTo(map);
  }, [basemap]);

  // Render markers / clusters / bubbles whenever data or display mode changes
  useEffect(() => {
    const map = mapRef.current;
    const group = overlayGroupRef.current;
    if (!map || !group || !data) return;

    group.clearLayers();

    if (layerMode === 'states') {
      data.state_bubbles.forEach((st) => {
        const radius = Math.max(8, Math.min(34, Math.sqrt(st.households_k) * 0.48));
        const color = getPenetrationColor(st.penetration_pct);
        const circle = L.circleMarker([st.lat, st.lon], {
          radius,
          color: st.is_underserved ? '#fdba74' : '#e2e8f0',
          weight: st.is_underserved ? 2 : 1,
          fillColor: color,
          fillOpacity: 0.72,
        });
        circle.bindTooltip(
          `<div class="text-xs">
            <div class="font-bold text-white">${st.state} (${st.region})</div>
            <div class="font-mono mt-1">HH: ${formatNumber(st.households_k, 1)}k · Terr: ${st.territories}</div>
            <div class="font-mono">Cust: ${formatNumber(st.customers)} · Pen: <b>${st.penetration_pct.toFixed(3)}%</b></div>
            <div class="font-mono">Rev: ₹${st.revenue_cr.toFixed(2)} Cr</div>
          </div>`,
          { direction: 'top', sticky: true }
        );
        circle.bindPopup(
          `<div class="text-xs min-w-[200px]">
            <div class="font-bold text-cyan-300 text-sm">${st.state}</div>
            <div class="text-slate-400 mb-2">${st.region} Region · ${st.territories} territories</div>
            <div class="grid grid-cols-2 gap-1.5 font-mono">
              <span>Households:</span><span class="text-right text-white">${formatNumber(st.households_k, 1)}k</span>
              <span>Customers:</span><span class="text-right text-white">${formatNumber(st.customers)}</span>
              <span>Penetration:</span><span class="text-right text-cyan-300">${st.penetration_pct.toFixed(3)}%</span>
              <span>Revenue:</span><span class="text-right text-emerald-300">₹${st.revenue_cr.toFixed(2)} Cr</span>
            </div>
          </div>`
        );
        circle.addTo(group);
      });
      return;
    }

    if (layerMode === 'cities') {
      data.city_bubbles.forEach((c) => {
        const radius = Math.max(5, Math.min(26, Math.sqrt(c.households_k) * 0.62));
        const color = getPenetrationColor(c.penetration_pct);
        const circle = L.circleMarker([c.lat, c.lon], {
          radius,
          color: c.is_underserved ? '#fed7aa' : '#e2e8f0',
          weight: c.is_underserved ? 1.8 : 0.9,
          fillColor: color,
          fillOpacity: 0.78,
        });
        circle.bindTooltip(
          `<div class="text-xs">
            <div class="font-bold text-white">${c.city}, ${c.state}</div>
            <div class="font-mono mt-1">HH: ${formatNumber(c.households_k, 1)}k · Terr: ${c.territories}</div>
            <div class="font-mono">Cust: ${formatNumber(c.customers)} · Pen: <b>${c.penetration_pct.toFixed(3)}%</b></div>
            <div class="font-mono">Demand: ${c.avg_demand} · Comp: ${c.avg_competitors}</div>
          </div>`,
          { direction: 'top', sticky: true }
        );
        circle.addTo(group);
      });
      return;
    }

    // Territory markers (with optional clustering!)
    const targetLayer = useCluster
      ? L.markerClusterGroup({
          showCoverageOnHover: false,
          maxClusterRadius: 42,
          iconCreateFunction: (cluster) => {
            const count = cluster.getChildCount();
            const children = cluster.getAllChildMarkers();
            const anyZero = children.some((m) => m.options?.zephyrMeta?.is_zero_customer);
            const size = count < 10 ? 34 : count < 30 ? 42 : 50;
            return L.divIcon({
              html: `<span>${count}</span>`,
              className: `zephyr-cluster ${anyZero ? 'zephyr-cluster-under' : ''}`,
              iconSize: L.point(size, size),
            });
          },
        })
      : group;

    data.markers.forEach((m) => {
      const radius = Math.max(5.5, Math.min(20, Math.sqrt(m.households_k) * 0.9));
      const color = getPenetrationColor(m.penetration_pct);

      const circle = L.circleMarker([m.lat, m.lon], {
        radius,
        color: m.is_zero_customer ? '#fb923c' : m.is_underserved ? '#c084fc' : '#e2e8f0',
        weight: m.is_zero_customer ? 2 : 1,
        fillColor: color,
        fillOpacity: 0.82,
        zephyrMeta: m,
      });

      const tooltipHtml = `
        <div class="text-xs leading-snug">
          <div class="font-bold text-white">${m.territory_id} · ${m.city}, ${m.state}</div>
          <div class="font-mono mt-1 space-y-0.5 text-[11px]">
            <div>HH: <span class="text-cyan-300">${m.households_k.toFixed(1)}k</span> · Cust: <span class="text-white">${formatNumber(m.active_customers)}</span></div>
            <div>Pen: <b>${m.penetration_pct.toFixed(3)}%</b> · Comp: ${m.competitors}</div>
            <div>Rev: <span class="text-emerald-300">${formatINR(m.annual_revenue_inr)}</span></div>
          </div>
        </div>
      `;

      const popupHtml = `
        <div class="text-xs min-w-[225px]">
          <div class="flex items-center justify-between gap-2">
            <span class="font-bold text-cyan-300 text-sm">${m.territory_id}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              m.is_zero_customer
                ? 'bg-orange-500/20 text-orange-300'
                : m.is_underserved
                ? 'bg-purple-500/20 text-purple-300'
                : 'bg-emerald-500/20 text-emerald-300'
            }">${m.is_zero_customer ? 'Zero Customers' : m.is_underserved ? 'Underserved' : 'Above Avg'}</span>
          </div>
          <div class="font-semibold text-white mt-0.5">${m.city}, ${m.state}</div>
          <div class="text-[11px] text-slate-400 mb-2">${m.region} Region · PIN ${m.postal_code || 'MISSING'}</div>
          <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px] border-t border-white/10 pt-2">
            <span class="text-slate-400 font-sans">Households:</span><span class="text-right text-cyan-300">${m.households_k.toFixed(1)}k</span>
            <span class="text-slate-400 font-sans">Active Customers:</span><span class="text-right text-white">${formatNumber(m.active_customers)}</span>
            <span class="text-slate-400 font-sans">Penetration:</span><span class="text-right text-white font-semibold">${m.penetration_pct.toFixed(3)}%</span>
            <span class="text-slate-400 font-sans">Annual Revenue:</span><span class="text-right text-emerald-300">${formatINR(m.annual_revenue_inr)}</span>
            <span class="text-slate-400 font-sans">Competitors:</span><span class="text-right text-slate-200">${m.competitors}</span>
            <span class="text-slate-400 font-sans">Search Demand:</span><span class="text-right text-violet-300">${m.search_demand}/100</span>
            <span class="text-slate-400 font-sans">Income Index:</span><span class="text-right text-slate-200">${m.avg_income_index.toFixed(2)}</span>
            <span class="text-slate-400 font-sans">Coordinates:</span><span class="text-right text-slate-300">${m.lat.toFixed(3)}, ${m.lon.toFixed(3)}</span>
          </div>
          <div class="text-[10px] text-slate-400 mt-2 pt-1 border-t border-white/10">Coord QC: ${m.coord_status}</div>
        </div>
      `;

      circle.bindTooltip(tooltipHtml, { direction: 'top' });
      circle.bindPopup(popupHtml);
      targetLayer.addLayer(circle);
    });

    if (useCluster) {
      group.addLayer(targetLayer);
    }
  }, [data, useCluster, layerMode]);

  const handleReset = () => {
    setRegion('all');
    setStateFilter('all');
    setCityFilter('all');
    setMaxPen(1.0);
    setMinRevCr(0);
    setUnderservedOnly(false);
    mapRef.current?.setView([22.5, 79.0], 5);
  };

  return (
    <>
      <PageBackdrop
        image={mapBg}
        position="50% 45%"
        overlay="from-[#040914]/80 via-[#050d20]/66 to-[#040914]/90"
        accentColor="rgba(56, 189, 248, 0.24)"
        parallaxStrength={14}
        particleCount={12}
      />

      <PageHeader
        eyebrow="Page 05 · Interactive Geospatial Map"
        title="India Fibre Coverage & Opportunity Map"
        description="Real cleaned latitude/longitude coordinates for all 211 territories inside India (6°–37°N, 68°–98°E). Marker size shows households; marker color shows penetration."
        actions={
          <button
            onClick={() =>
              triggerDownload(
                api.exportUrl({
                  format: 'geojson',
                  region,
                  state: stateFilter,
                  city: cityFilter,
                  underserved_only: underservedOnly ? 'true' : undefined,
                }),
                'zephyrlink_territories.geojson'
              )
            }
            className="flex items-center gap-2 px-4 py-2 rounded-xl glass-panel border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15 transition"
          >
            <Download className="w-4 h-4" />
            Export GeoJSON
          </button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {/* Filter & Layer Controls */}
      <GlassCard className="p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Region</label>
            <select
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setStateFilter('all');
                setCityFilter('all');
              }}
              className="glass-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All Regions</option>
              {data?.filter_options?.regions?.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">State</label>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter('all');
              }}
              className="glass-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All States</option>
              {data?.filter_options?.states?.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">City</label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All Cities</option>
              {data?.filter_options?.cities?.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Max Pen.</span>
              <span className="font-mono text-cyan-300">{maxPen >= 1 ? 'All' : `≤${maxPen.toFixed(2)}%`}</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={maxPen}
              onChange={(e) => setMaxPen(parseFloat(e.target.value))}
              className="zephyr-range w-full"
            />
          </div>

          <div>
            <label className="flex justify-between text-[10px] uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Min Rev.</span>
              <span className="font-mono text-violet-300">≥₹{minRevCr.toFixed(1)} Cr</span>
            </label>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={minRevCr}
              onChange={(e) => setMinRevCr(parseFloat(e.target.value))}
              className="zephyr-range w-full"
            />
          </div>

          <button
            onClick={handleReset}
            className="glass-input rounded-xl px-3 py-2 text-xs flex items-center justify-center gap-1.5 hover:border-cyan-400/50 text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset View
          </button>
        </div>

        {/* Layer switcher row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-white/10 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-cyan-300" />
            {[
              { id: 'territories', label: 'Territories' },
              { id: 'cities', label: 'City Bubbles' },
              { id: 'states', label: 'State Bubbles' },
            ].map((mode) => (
              <button
                key={mode.id}
                onClick={() => setLayerMode(mode.id)}
                className={`px-3 py-1 rounded-lg border transition text-[11px] font-medium ${
                  layerMode === mode.id
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}

            <label className="inline-flex items-center gap-1.5 ml-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={useCluster}
                onChange={(e) => setUseCluster(e.target.checked)}
                disabled={layerMode !== 'territories'}
                className="accent-cyan-400"
              />
              Cluster markers
            </label>

            <label className="inline-flex items-center gap-1.5 ml-2 cursor-pointer text-orange-300 font-medium">
              <input
                type="checkbox"
                checked={underservedOnly}
                onChange={(e) => setUnderservedOnly(e.target.checked)}
                className="accent-orange-400"
              />
              Underserved Layer Only
            </label>
          </div>

          <div className="flex items-center gap-2">
            <MapIcon className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={basemap}
              onChange={(e) => setBasemap(e.target.value)}
              className="glass-input rounded-lg px-2.5 py-1 text-[11px]"
            >
              {Object.entries(TILE_LAYERS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>
      </GlassCard>

      {/* Main Map Container + Overlay Legend */}
      <GlassCard className="p-2 relative overflow-hidden">
        {loading && !data && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#040914]/80">
            <LoadingScreen label="Plotting real India coordinates..." />
          </div>
        )}

        <div
          ref={mapContainerRef}
          className="w-full h-[540px] lg:h-[600px] rounded-xl overflow-hidden z-10"
        />

        {/* Custom floating legend */}
        <div className="absolute bottom-5 left-5 z-[400] glass-panel rounded-xl px-3.5 py-3 text-[11px] border border-cyan-400/30 max-w-[230px]">
          <div className="font-semibold text-white mb-1.5">Penetration Color Scale</div>
          <div className="space-y-1 text-slate-300">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> 0.00% (Zero Customers)</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-purple-500 inline-block" /> &lt; 0.15% (Low)</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-sky-400 inline-block" /> 0.15% – 0.30% (Medium)</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" /> ≥ 0.30% (High)</div>
          </div>
          <div className="mt-2 pt-2 border-t border-white/10 text-[10px] text-slate-400">
            Marker size ∝ √Households · Orange ring = 0 active customers
          </div>
        </div>

        {/* Live map stats pill */}
        {data && (
          <div className="absolute top-5 right-5 z-[400] glass-panel rounded-xl px-3.5 py-2.5 text-[11px] font-mono border border-white/15 space-y-0.5">
            <div className="text-white">Mapped: <span className="text-cyan-300 font-bold">{data.mapped_count}</span></div>
            <div className="text-slate-300">Underserved: <span className="text-purple-300 font-bold">{data.underserved_count}</span></div>
            <div className="text-slate-300">Zero-Cust: <span className="text-orange-300 font-bold">{data.zero_customer_count}</span></div>
            <div className="text-slate-400 text-[10px]">Avg Pen: {data.company_overall_penetration_pct.toFixed(3)}%</div>
          </div>
        )}
      </GlassCard>
    </>
  );
}
