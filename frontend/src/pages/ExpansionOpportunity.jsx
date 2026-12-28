import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import expansionBg from '../assets/backgrounds/expansion-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import ChartTooltip from '../components/ChartTooltip';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatNumber, triggerDownload } from '../services/api';

const MEDAL_STYLES = [
  'from-amber-400/25 to-yellow-500/5 border-amber-400/45 text-amber-300',
  'from-cyan-400/25 to-sky-500/5 border-cyan-400/45 text-cyan-300',
  'from-violet-400/25 to-purple-500/5 border-violet-400/45 text-violet-300',
];

export default function ExpansionOpportunity() {
  const [level, setLevel] = useState('city');
  const [wHh, setWHh] = useState(0.4);
  const [wDem, setWDem] = useState(0.3);
  const [wRoom, setWRoom] = useState(0.3);
  const [wComp, setWComp] = useState(0.2);
  const [selectedValidationId, setSelectedValidationId] = useState(null);

  const { data, loading, error, refetch } = useApi(
    () => api.getExpansion({ level, w_hh: wHh, w_dem: wDem, w_room: wRoom, w_comp: wComp }),
    [level, wHh, wDem, wRoom, wComp]
  );

  const { data: sens } = useApi(() => api.getSensitivity({ level }), [level]);

  const resetWeights = () => {
    setWHh(0.4);
    setWDem(0.3);
    setWRoom(0.3);
    setWComp(0.2);
  };

  const activeValidationKey =
    selectedValidationId && data?.manual_validation?.[selectedValidationId]
      ? selectedValidationId
      : data?.top_3?.[0]?.id;

  return (
    <>
      <PageBackdrop
        image={expansionBg}
        position="50% 48%"
        overlay="from-[#040914]/80 via-[#050d20]/66 to-[#040914]/90"
        accentColor="rgba(168, 85, 247, 0.25)"
        parallaxStrength={16}
        particleCount={16}
      />

      <PageHeader
        eyebrow="Page 06 · Expansion Opportunity Analysis"
        title="Transparent Underserved Market Scoring"
        description="Min-max normalized scoring restricted strictly to markets below company penetration. Adjust weights live or inspect ±0.1 sensitivity stability and raw-territory manual checks."
        actions={
          <>
            <div className="glass-panel rounded-xl p-1 flex items-center gap-1 text-xs">
              {['city', 'state', 'territory'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => {
                    setLevel(lvl);
                    setSelectedValidationId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg capitalize font-medium transition ${
                    level === lvl
                      ? 'bg-gradient-to-r from-cyan-500/30 to-violet-500/30 text-white border border-cyan-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                triggerDownload(
                  api.exportUrl({ format: 'csv', scope: 'expansion', level }),
                  `zephyrlink_expansion_${level}.csv`
                )
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15 transition"
            >
              <Download className="w-3.5 h-3.5" /> Export Ranking
            </button>
          </>
        }
      />

      {loading && !data && <LoadingScreen label="Scoring underserved expansion markets..." />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/* Interactive Formula & Weight Sliders */}
          <GlassCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-cyan-300" />
                <h2 className="font-display font-semibold text-sm text-white">
                  Scoring Formula & Normalization Population
                </h2>
              </div>
              <button
                onClick={resetWeights}
                className="text-[11px] flex items-center gap-1 text-slate-300 hover:text-cyan-300 transition"
              >
                <RotateCcw className="w-3 h-3" /> Reset Default Weights (0.4 / 0.3 / 0.3 / 0.2)
              </button>
            </div>

            <div className="rounded-xl bg-[#07142e]/85 border border-cyan-400/20 px-4 py-2.5 text-xs font-mono text-cyan-200 mb-4 overflow-x-auto whitespace-nowrap">
              {data.formula}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-300">Households Weight (+)</span>
                  <span className="font-mono text-cyan-300 font-semibold">{wHh.toFixed(1)}</span>
                </div>
                <input type="range" min="0" max="0.8" step="0.1" value={wHh} onChange={(e) => setWHh(parseFloat(e.target.value))} className="zephyr-range w-full" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-300">Demand Weight (+)</span>
                  <span className="font-mono text-violet-300 font-semibold">{wDem.toFixed(1)}</span>
                </div>
                <input type="range" min="0" max="0.8" step="0.1" value={wDem} onChange={(e) => setWDem(parseFloat(e.target.value))} className="zephyr-range w-full" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-300">Room to Grow Weight (+)</span>
                  <span className="font-mono text-emerald-300 font-semibold">{wRoom.toFixed(1)}</span>
                </div>
                <input type="range" min="0" max="0.8" step="0.1" value={wRoom} onChange={(e) => setWRoom(parseFloat(e.target.value))} className="zephyr-range w-full" />
              </div>
              <div>
                <div className="flex justify-between mb-1.5">
                  <span className="text-slate-300">Competitors Penalty (−)</span>
                  <span className="font-mono text-orange-300 font-semibold">{wComp.toFixed(1)}</span>
                </div>
                <input type="range" min="0" max="0.6" step="0.1" value={wComp} onChange={(e) => setWComp(parseFloat(e.target.value))} className="zephyr-range w-full" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 pt-3 border-t border-white/10 text-[11px] text-slate-300 font-mono">
              <span>Company Penetration Threshold: <strong className="text-white">{data.overall_penetration_pct.toFixed(3)}%</strong></span>
              <span>Eligible Population: <strong className="text-cyan-300">{data.eligible_underserved_count}</strong> / {data.total_areas} {level}s</span>
              <span>Excluded (Above Avg): <strong className="text-slate-400">{data.excluded_above_avg_count}</strong></span>
              <span>HH Range: [{data.normalization_stats.households_k.min}k – {data.normalization_stats.households_k.max}k]</span>
              <span>Demand Range: [{data.normalization_stats.demand.min} – {data.normalization_stats.demand.max}]</span>
            </div>
          </GlassCard>

          {/* Small-sample caution callout if triggered (e.g. Vellore) */}
          {data.has_small_sample_in_top3 && (
            <div className="glass-panel rounded-2xl p-4 border border-amber-400/40 bg-amber-500/[0.06] flex items-start gap-3 text-xs">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-amber-300 text-sm">
                  Manual Validation Alert: Single-Territory Small-Sample Outlier Detected
                </div>
                <p className="text-slate-200 mt-1 leading-relaxed">
                  Strictly by formula score, a single-territory market enters the Top 3 due to an extreme demand reading on a small household base. Following the Workora guide, our <strong>size-vetted recommendation</strong> replaces it with{' '}
                  <strong className="text-cyan-300">{data.vetted_top_3[2]?.area_label}</strong> ({data.vetted_top_3[2]?.households_k}k HH across {data.vetted_top_3[2]?.territories} territories, only {data.vetted_top_3[2]?.competitors} avg competitors).
                </p>
              </div>
            </div>
          )}

          {/* Top 3 Opportunity Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Top 3 Formula-Ranked Opportunities ({level} level)
              </h2>
              <span className="text-[11px] text-slate-400">Click any card to inspect raw territory rows below</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.top_3.map((area, idx) => (
                <button
                  key={area.id}
                  onClick={() => setSelectedValidationId(area.id)}
                  className={`text-left glass-panel glass-panel-hover rounded-2xl p-5 bg-gradient-to-br border relative overflow-hidden ${MEDAL_STYLES[idx]}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <span className="text-[11px] font-mono uppercase tracking-wider font-bold">
                        Rank #{idx + 1}
                      </span>
                      <h3 className="font-display font-bold text-xl text-white mt-0.5 leading-tight">
                        {area.city}
                      </h3>
                      <p className="text-xs text-slate-300">{area.state} · {area.region}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-wider text-slate-300">Score</div>
                      <div className="font-display font-bold text-2xl text-white tabular-nums">
                        {area.score.toFixed(3)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-100 mt-2">
                    <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] font-sans text-slate-400">Households</div>
                      <div>{formatNumber(area.households_k, 1)}k</div>
                    </div>
                    <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] font-sans text-slate-400">Penetration</div>
                      <div className="text-orange-300">{area.penetration_pct.toFixed(2)}%</div>
                    </div>
                    <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] font-sans text-slate-400">Demand</div>
                      <div className="text-cyan-300">{area.search_demand.toFixed(1)}/100</div>
                    </div>
                    <div className="bg-black/25 rounded-lg px-2.5 py-1.5">
                      <div className="text-[10px] font-sans text-slate-400">Competitors</div>
                      <div>{area.competitors.toFixed(1)} avg</div>
                    </div>
                  </div>

                  {area.small_sample_caution && (
                    <div className="mt-3 text-[11px] bg-amber-500/20 border border-amber-400/35 rounded-lg px-2.5 py-1.5 text-amber-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Single-territory caution ({area.territories} row)
                    </div>
                  )}
                  {!area.small_sample_caution && (
                    <div className="mt-3 text-[11px] text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      {area.territories} territor{area.territories === 1 ? 'y' : 'ies'} · Vetted scale
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* 4 Analytical Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Top 12 Opportunity Ranking
              </h2>
              <p className="text-xs text-slate-400 mb-3">Composite score on the eligible underserved population</p>
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.ranked.slice(0, 12)}
                    layout="vertical"
                    margin={{ top: 2, right: 16, left: 16, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} />
                    <YAxis
                      dataKey="city"
                      type="category"
                      width={100}
                      tick={{ fill: '#e2e8f0', fontSize: 10.5 }}
                      axisLine={false}
                    />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `${Number(v).toFixed(3)} (${entry.payload.state})`
                          }
                        />
                      }
                    />
                    <Bar dataKey="score" name="Opportunity Score" radius={[0, 6, 6, 0]}>
                      {data.ranked.slice(0, 12).map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            idx === 0
                              ? '#f59e0b'
                              : idx === 1
                              ? '#22d3ee'
                              : entry.small_sample_caution
                              ? '#fb923c'
                              : '#8b5cf6'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Households vs Penetration (Underserved)
              </h2>
              <p className="text-xs text-slate-400 mb-3">Bubble size = Opportunity score</p>
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, left: -6, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis type="number" dataKey="households_k" name="Households" unit="k" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis type="number" dataKey="penetration_pct" name="Penetration" unit="%" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <ZAxis type="number" dataKey="score" range={[40, 260]} name="Score" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload;
                        return (
                          <div className="rounded-xl bg-[#071229]/95 border border-cyan-400/35 px-3 py-2 text-xs">
                            <div className="font-bold text-white">#{p.rank} {p.area_label}</div>
                            <div className="font-mono text-[11px] mt-1 space-y-0.5">
                              <div>Score: <span className="text-amber-300">{p.score.toFixed(3)}</span></div>
                              <div>HH: <span className="text-cyan-300">{p.households_k}k</span></div>
                              <div>Pen: <span className="text-white">{p.penetration_pct.toFixed(3)}%</span></div>
                              <div>Demand: <span className="text-violet-300">{p.search_demand}</span></div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Scatter data={data.ranked}>
                      {data.ranked.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={idx < 3 ? '#fbbf24' : entry.penetration_pct === 0 ? '#f97316' : '#38bdf8'}
                          fillOpacity={0.8}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Demand vs Competition Matrix
              </h2>
              <p className="text-xs text-slate-400 mb-3">Upper-left = high demand, low competition sweet spot</p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, left: -6, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis type="number" dataKey="competitors" name="Competitors" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis type="number" dataKey="search_demand" name="Search Demand" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <ZAxis type="number" dataKey="households_k" range={[40, 260]} />
                    <ReferenceLine y={80} stroke="rgba(34,211,238,0.4)" strokeDasharray="4 4" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload;
                        return (
                          <div className="rounded-xl bg-[#071229]/95 border border-cyan-400/35 px-3 py-2 text-xs">
                            <div className="font-bold text-white">{p.area_label}</div>
                            <div className="font-mono text-[11px] mt-1">
                              Demand {p.search_demand} · Comp {p.competitors} · HH {p.households_k}k
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Scatter data={data.ranked}>
                      {data.ranked.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={idx < 3 ? '#f59e0b' : '#a855f7'}
                          fillOpacity={0.78}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Opportunity Score Distribution
              </h2>
              <p className="text-xs text-slate-400 mb-3">Spread of scores across all {data.eligible_underserved_count} underserved {level}s</p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.score_distribution} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="range" tick={{ fill: '#cbd5e1', fontSize: 10.5 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} />
                    <Tooltip content={<ChartTooltip formatter={(v) => `${v} areas`} />} />
                    <Bar dataKey="count" name="Areas" fill="#22d3ee" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Sensitivity Analysis (±0.1) */}
          {sens && (
            <GlassCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="font-display font-semibold text-base text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-cyan-300" />
                    Weight Sensitivity Analysis (±0.1 Perturbation)
                  </h2>
                  <p className="text-xs text-slate-400">
                    9 scenarios varying each weight by ±0.1 to verify Top-3 ranking stability (Spearman rank correlation ρ)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sens.top3_stability.slice(0, 4).map((s) => (
                    <span
                      key={s.id}
                      className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-200"
                    >
                      {s.id.split(',')[0]}: {s.top3_appearances}/{s.total_scenarios} ({s.stability_pct}%)
                    </span>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[10.5px] uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pr-3">Scenario</th>
                      <th className="py-2.5 px-3">Rank #1</th>
                      <th className="py-2.5 px-3">Rank #2</th>
                      <th className="py-2.5 px-3">Rank #3</th>
                      <th className="py-2.5 px-3 text-center">Top-3 Overlap</th>
                      <th className="py-2.5 pl-3 text-right">Spearman ρ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {sens.scenarios.map((sc) => (
                      <tr key={sc.scenario} className="hover:bg-white/[0.04]">
                        <td className="py-2 pr-3 font-medium text-white whitespace-nowrap">{sc.scenario}</td>
                        <td className="py-2 px-3 text-amber-300 font-medium whitespace-nowrap">
                          {sc.rank_1} <span className="font-mono text-[10px] text-slate-400">({sc.rank_1_score})</span>
                        </td>
                        <td className="py-2 px-3 text-cyan-300 whitespace-nowrap">
                          {sc.rank_2} <span className="font-mono text-[10px] text-slate-400">({sc.rank_2_score})</span>
                        </td>
                        <td className="py-2 px-3 text-violet-300 whitespace-nowrap">
                          {sc.rank_3} <span className="font-mono text-[10px] text-slate-400">({sc.rank_3_score})</span>
                        </td>
                        <td className="py-2 px-3 text-center font-mono">
                          <span className={`px-2 py-0.5 rounded-full text-[11px] ${sc.top3_overlap === 3 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                            {sc.top3_overlap}/3
                          </span>
                        </td>
                        <td className="py-2 pl-3 text-right font-mono text-white">{sc.spearman_corr.toFixed(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}

          {/* Manual Validation Raw Rows */}
          {activeValidationKey && data.manual_validation[activeValidationKey] && (
            <GlassCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div>
                  <h2 className="font-display font-semibold text-base text-white">
                    Manual Validation: Underlying Territories for {activeValidationKey}
                  </h2>
                  <p className="text-xs text-slate-400">Verify raw territory numbers directly against the cleaned CSV</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.ranked.slice(0, 5).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setSelectedValidationId(r.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                        activeValidationKey === r.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                          : 'border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      #{r.rank} {r.city}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-white/10 text-[10.5px] font-sans uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-3">TerritoryID</th>
                      <th className="py-2 px-3">PIN</th>
                      <th className="py-2 px-3 text-right">HH (k)</th>
                      <th className="py-2 px-3 text-right">Customers</th>
                      <th className="py-2 px-3 text-right">Demand</th>
                      <th className="py-2 px-3 text-right">Competitors</th>
                      <th className="py-2 px-3 text-right">Income Idx</th>
                      <th className="py-2 pl-3 text-right">Coordinates</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {data.manual_validation[activeValidationKey].map((row) => (
                      <tr key={row.territory_id} className="hover:bg-white/[0.04]">
                        <td className="py-2 pr-3 text-cyan-300 font-semibold">{row.territory_id}</td>
                        <td className="py-2 px-3 text-slate-300">{row.postal_code || 'MISSING'}</td>
                        <td className="py-2 px-3 text-right text-white">{row.households_k.toFixed(1)}</td>
                        <td className="py-2 px-3 text-right text-orange-300">{row.active_customers}</td>
                        <td className="py-2 px-3 text-right text-violet-300">{row.search_demand}</td>
                        <td className="py-2 px-3 text-right text-slate-200">{row.competitors}</td>
                        <td className="py-2 px-3 text-right text-slate-200">{row.avg_income_index.toFixed(2)}</td>
                        <td className="py-2 pl-3 text-right text-slate-400">{row.lat}, {row.lon}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          )}
        </div>
      )}
    </>
  );
}
