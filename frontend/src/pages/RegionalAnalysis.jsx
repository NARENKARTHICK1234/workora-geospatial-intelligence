import { Download, Globe2, Info } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import regionalBg from '../assets/backgrounds/regional-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import ChartTooltip from '../components/ChartTooltip';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatNumber, triggerDownload } from '../services/api';

const REG_COLORS = ['#a855f7', '#38bdf8', '#22d3ee', '#818cf8', '#10b981', '#0ea5e9'];

export default function RegionalAnalysis() {
  const { data, loading, error, refetch } = useApi(() => api.getRegions(), []);

  return (
    <>
      <PageBackdrop
        image={regionalBg}
        position="50% 50%"
        overlay="from-[#040914]/78 via-[#050d20]/62 to-[#040914]/88"
        accentColor="rgba(139, 92, 246, 0.25)"
        parallaxStrength={15}
        particleCount={16}
      />

      <PageHeader
        eyebrow="Page 03 · Regional Analysis"
        title="Six-Region Performance Benchmark"
        description="Official Workora 6-region mapping (Central, East, North, Northeast, South, West). Every ratio is computed from aggregated sums so large territories are properly weighted."
        actions={
          <button
            onClick={() =>
              triggerDownload(api.exportUrl({ format: 'csv', scope: 'regions' }), 'zephyrlink_regions.csv')
            }
            className="flex items-center gap-2 px-4 py-2 rounded-xl glass-panel border border-violet-400/35 text-xs font-semibold text-violet-200 hover:bg-violet-500/15 transition"
          >
            <Download className="w-4 h-4" />
            Export Regional CSV
          </button>
        }
      />

      {loading && <LoadingScreen label="Computing regional aggregations..." />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/* Methodology callout */}
          <div className="glass-panel rounded-2xl p-4 border border-cyan-400/25 flex items-start gap-3 text-xs text-slate-200">
            <div className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-300 shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-cyan-300">Exact Aggregation Formula:</span>{' '}
              {data.methodology} Company baseline penetration is{' '}
              <strong className="font-mono text-white">
                {data.overall.overall_penetration_pct.toFixed(3)}%
              </strong>{' '}
              and revenue per household is{' '}
              <strong className="font-mono text-white">
                ₹{data.overall.revenue_per_household.toFixed(2)}
              </strong>
              .
            </div>
          </div>

          {/* 6 Region Snapshot Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {data.regions.map((r, idx) => {
              const aboveAvg = r.penetration_pct >= data.overall.overall_penetration_pct;
              return (
                <GlassCard key={r.region} hover className="p-4" delay={idx * 0.04}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Globe2 className="w-4 h-4 text-cyan-300" />
                        <h3 className="font-display font-bold text-base text-white">{r.region}</h3>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {r.state_count} states · {r.city_count} cities · {r.territories} territories
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        aboveAvg
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-violet-500/15 text-violet-300 border-violet-500/30'
                      }`}
                    >
                      {aboveAvg ? 'Above Avg' : 'Below Avg'}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                    <div className="bg-white/[0.04] rounded-xl p-2.5">
                      <div className="text-[10px] font-sans text-slate-400">HH (k)</div>
                      <div className="text-white font-semibold mt-0.5">{formatNumber(r.households_k, 1)}</div>
                    </div>
                    <div className="bg-white/[0.04] rounded-xl p-2.5">
                      <div className="text-[10px] font-sans text-slate-400">Pen.</div>
                      <div className={`font-semibold mt-0.5 ${aboveAvg ? 'text-emerald-300' : 'text-violet-300'}`}>
                        {r.penetration_pct.toFixed(3)}%
                      </div>
                    </div>
                    <div className="bg-white/[0.04] rounded-xl p-2.5">
                      <div className="text-[10px] font-sans text-slate-400">Rev/HH</div>
                      <div className="text-cyan-300 font-semibold mt-0.5">₹{r.revenue_per_hh.toFixed(2)}</div>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">Regional Household Comparison</h2>
              <p className="text-xs text-slate-400 mb-3">Addressable households in thousands</p>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 12, left: -4, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="region" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} />
                    <Tooltip content={<ChartTooltip formatter={(v) => `${formatNumber(v, 1)}k HH`} />} />
                    <Bar dataKey="households_k" name="Households (k)" fill="#38bdf8" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">Regional Customer Distribution</h2>
              <p className="text-xs text-slate-400 mb-3">Share of {formatNumber(data.overall.active_customers)} active subscribers</p>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.regions}
                      dataKey="customers"
                      nameKey="region"
                      innerRadius={58}
                      outerRadius={92}
                      paddingAngle={3}
                      stroke="rgba(4,9,20,0.85)"
                      strokeWidth={2}
                    >
                      {data.regions.map((_, i) => (
                        <Cell key={i} fill={REG_COLORS[i % REG_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `${formatNumber(v)} (${entry.payload.customer_share_pct}%)`
                          }
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">Regional Revenue Comparison</h2>
              <p className="text-xs text-slate-400 mb-3">Total annual billing in ₹ Crore</p>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="region" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} unit=" Cr" />
                    <Tooltip content={<ChartTooltip formatter={(v) => `₹${Number(v).toFixed(2)} Cr`} />} />
                    <Bar dataKey="revenue_cr" name="Revenue (₹ Cr)" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Penetration vs Revenue Per Household
              </h2>
              <p className="text-xs text-slate-400 mb-3">Aggregated regional efficiency benchmark</p>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="region" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis yAxisId="left" tick={{ fill: '#38bdf8', fontSize: 11 }} axisLine={false} unit="%" />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: '#10b981', fontSize: 11 }} axisLine={false} unit="₹" />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, name) =>
                            name.includes('%') ? `${Number(v).toFixed(3)}%` : `₹${Number(v).toFixed(2)}`
                          }
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <ReferenceLine yAxisId="left" y={data.overall.overall_penetration_pct} stroke="#f97316" strokeDasharray="4 4" />
                    <Bar yAxisId="left" dataKey="penetration_pct" name="Penetration (%)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                    <Bar yAxisId="right" dataKey="revenue_per_hh" name="Rev / HH (₹)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Interactive Regional Comparison Table */}
          <GlassCard className="overflow-hidden">
            <div className="px-5 py-4 border-b border-white/10">
              <h2 className="font-display font-semibold text-base text-white">Regional Comparison Table</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-white/[0.03] border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="px-4 py-3">Region</th>
                    <th className="px-4 py-3">Terr.</th>
                    <th className="px-4 py-3 text-right">HH (k)</th>
                    <th className="px-4 py-3 text-right">Customers</th>
                    <th className="px-4 py-3 text-right">Penetration</th>
                    <th className="px-4 py-3 text-right">Revenue (₹ Cr)</th>
                    <th className="px-4 py-3 text-right">Rev / HH</th>
                    <th className="px-4 py-3 text-right">Demand</th>
                    <th className="px-4 py-3 text-right">Comp.</th>
                    <th className="px-4 py-3">Included States</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.regions.map((r) => (
                    <tr key={r.region} className="hover:bg-cyan-500/[0.05]">
                      <td className="px-4 py-3 font-semibold text-white">{r.region}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {r.territories} <span className="text-[10px] text-orange-300">({r.zero_customer_territories} zero)</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200">{formatNumber(r.households_k, 1)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200">{formatNumber(r.customers)}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-cyan-300">{r.penetration_pct.toFixed(3)}%</td>
                      <td className="px-4 py-3 text-right font-mono text-white">₹{r.revenue_cr.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-300">₹{r.revenue_per_hh.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200">{r.avg_demand.toFixed(1)}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-200">{r.avg_competitors.toFixed(2)}</td>
                      <td className="px-4 py-3 text-[11px] text-slate-400 max-w-xs truncate" title={r.states.join(', ')}>
                        {r.states.join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}
    </>
  );
}
