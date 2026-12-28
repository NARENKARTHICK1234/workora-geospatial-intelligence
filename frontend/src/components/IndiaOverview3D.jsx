import { useState } from 'react';
import { getPenetrationColor } from '../services/api';

const LON_MIN = 68;
const LON_MAX = 96;
const LAT_MIN = 7.5;
const LAT_MAX = 35.5;

function project(lat, lon, w, h) {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (w - 40) + 20;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (h - 36) + 18;
  return { x, y };
}

export default function IndiaOverview3D({ cityPoints = [] }) {
  const [hovered, setHovered] = useState(null);
  const w = 480;
  const h = 420;

  // Compute connecting fiber arcs between Mumbai/Delhi/Bengaluru and top active hubs
  const anchorNames = ['Mumbai', 'Delhi', 'Bengaluru', 'Kolkata', 'Hyderabad'];
  const anchors = anchorNames
    .map((n) => cityPoints.find((c) => c.city === n))
    .filter(Boolean);

  const arcs = [];
  for (let i = 0; i < anchors.length; i++) {
    for (let j = i + 1; j < anchors.length; j++) {
      const a = project(anchors[i].lat, anchors[i].lon, w, h);
      const b = project(anchors[j].lat, anchors[j].lon, w, h);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - Math.hypot(a.x - b.x, a.y - b.y) * 0.22;
      arcs.push({ key: `${i}-${j}`, d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}` });
    }
  }

  return (
    <div className="relative w-full h-[350px] flex items-center justify-center perspective-stage overflow-hidden">
      <div className="tilt-india-plane relative w-full max-w-[460px] h-full flex items-center justify-center">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id="arcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#818cf8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.85" />
            </linearGradient>
            <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
            </radialGradient>
            <pattern id="grid3d" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
            </pattern>
          </defs>

          {/* Subtle holographic base grid */}
          <rect x="8" y="8" width={w - 16} height={h - 16} rx="18" fill="rgba(6,16,38,0.45)" stroke="rgba(56,189,248,0.22)" />
          <rect x="8" y="8" width={w - 16} height={h - 16} rx="18" fill="url(#grid3d)" />

          {/* Glowing fiber links between core metros */}
          {arcs.map((arc) => (
            <path
              key={arc.key}
              d={arc.d}
              fill="none"
              stroke="url(#arcGrad)"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
          ))}

          {/* Actual 76 city coordinate points */}
          {cityPoints.map((c) => {
            const p = project(c.lat, c.lon, w, h);
            const r = Math.max(3.5, Math.min(13, Math.sqrt(c.households_k) * 0.4));
            const color = getPenetrationColor(c.penetration_pct);
            const isHovered = hovered?.city === c.city;
            return (
              <g
                key={`${c.city}-${c.state}`}
                className="cursor-pointer"
                onMouseEnter={() => setHovered({ ...c, x: p.x, y: p.y })}
                onMouseLeave={() => setHovered(null)}
              >
                {c.revenue_cr > 2 && (
                  <circle cx={p.x} cy={p.y} r={r * 2.1} fill="url(#nodeGlow)" />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? r + 2.5 : r}
                  fill={color}
                  fillOpacity={0.78}
                  stroke={isHovered ? '#ffffff' : 'rgba(226,232,240,0.55)'}
                  strokeWidth={isHovered ? 1.8 : 0.7}
                />
                {anchorNames.includes(c.city) && (
                  <text
                    x={p.x + r + 5}
                    y={p.y + 3}
                    fill="#cbd5e1"
                    fontSize="10"
                    fontWeight="600"
                    style={{ textShadow: '0 1px 4px #000' }}
                  >
                    {c.city}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Hover readout */}
      {hovered && (
        <div className="absolute bottom-3 left-3 glass-panel rounded-xl px-3.5 py-2.5 border border-cyan-400/35 text-xs z-20 pointer-events-none">
          <div className="font-semibold text-white">
            {hovered.city}, <span className="text-slate-300 font-normal">{hovered.state}</span>
          </div>
          <div className="grid grid-cols-3 gap-3 mt-1.5 font-mono text-[11px]">
            <div>
              <div className="text-slate-400 font-sans text-[10px]">HH</div>
              <div className="text-cyan-300">{hovered.households_k.toLocaleString('en-IN')}k</div>
            </div>
            <div>
              <div className="text-slate-400 font-sans text-[10px]">Pen.</div>
              <div className="text-white">{hovered.penetration_pct.toFixed(2)}%</div>
            </div>
            <div>
              <div className="text-slate-400 font-sans text-[10px]">Rev.</div>
              <div className="text-violet-300">₹{hovered.revenue_cr.toFixed(2)} Cr</div>
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="absolute top-2 right-2 flex flex-wrap items-center gap-2.5 text-[10px] text-slate-300 bg-[#050d20]/80 border border-white/10 px-2.5 py-1 rounded-full">
        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-orange-500 inline-block" />0%</span>
        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-purple-500 inline-block" />&lt;0.15%</span>
        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-sky-400 inline-block" />0.15–0.3%</span>
        <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />≥0.3%</span>
      </div>
    </div>
  );
}
