const API_BASE = import.meta.env.VITE_API_BASE || '/api';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') {
      qs.append(k, String(v));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

async function fetchJson(endpoint, params = {}) {
  const url = `${API_BASE}${endpoint}${buildQuery(params)}`;
  const res = await fetch(url);
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) msg = errBody.error;
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  getOverview: () => fetchJson('/overview'),
  getCleaningSummary: () => fetchJson('/cleaning-summary'),
  getTerritories: (params) => fetchJson('/territories', params),
  getRegions: () => fetchJson('/regions'),
  getStates: (params) => fetchJson('/states', params),
  getCities: (params) => fetchJson('/cities', params),
  getPenetration: (params) => fetchJson('/penetration', params),
  getGeospatial: (params) => fetchJson('/geospatial', params),
  getExpansion: (params) => fetchJson('/expansion-opportunities', params),
  getSensitivity: (params) => fetchJson('/sensitivity-analysis', params),
  getInsights: () => fetchJson('/insights'),
  exportUrl: (params) => `${API_BASE}/export${buildQuery(params)}`,
};

export function triggerDownload(url, fallbackFilename) {
  const a = document.createElement('a');
  a.href = url;
  if (fallbackFilename) a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function formatINR(value) {
  const num = Number(value || 0);
  if (num >= 1e7) return `₹${(num / 1e7).toFixed(2)} Cr`;
  if (num >= 1e5) return `₹${(num / 1e5).toFixed(2)} L`;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function formatNumber(value, decimals = 0) {
  return Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getPenetrationColor(pen) {
  const v = Number(pen || 0);
  if (v === 0) return '#f97316'; // amber-orange (zero customers)
  if (v < 0.15) return '#a855f7'; // violet (low)
  if (v < 0.30) return '#38bdf8'; // sky cyan (medium)
  return '#10b981'; // emerald (high)
}
