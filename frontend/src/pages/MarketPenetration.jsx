import { useState } from 'react';
import { Activity, AlertCircle, Target, TrendingUp } from 'lucide-react';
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
import penetrationBg from '../assets/backgrounds/penetration-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import KpiCard from '../components/KpiCard';
import ChartTooltip from '../components/ChartTooltip';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatNumber, getPenetrationColor } from '../services/api';

const TIER_COLORS = {
  'Zero Customers': '#f97316',
  'Low (<0.15%)': '#a855f7',
  'Medium (0.15–0.30%)': '#38bdf8',
  'High (≥0.30%)': '#10b981',
};

export default function MarketPenetration() {
  const [region, setRegion] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');

  const { data, loading, error, refetch } = useApi(
    () => api.getPenetration({ region, state: stateFilter, city: cityFilter }),
    [region, stateFilter, cityFilter]
  );

  return (
    <>
      <PageBackdrop
        image={penetrationBg}
        position="50% 45%"
        overlay="from-[#040914]/82 via-[#050d20]/68 to-[#040914]/90"
        accentColor="rgba(14, 165, 233, 0.25)"
        parallaxStrength={17}
        particleCount={16}
      />

      <PageHeader
        eyebrow="Page 04 · Market Penetration Analysis"
        title="Broadband Adoption & White-Space Diagnostics"
        description="Analyze household penetration across cities and territories using ActiveCustomers ÷ (HouseholdsThousands × 1,000) × 100 — pinpointing zero-customer pockets and high-household under-served markets."
        actions={
          <div className="flex flex-wrap gap-2">
            <select
              value={region}
              onChange={(e) => {
                setRegion(e.target.value);
                setStateFilter('all');
                setCityFilter('all');
              }}
              className="glass-input rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All Regions</option>
              {data?.filter_options?.regions?.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter('all');
              }}
              className="glass-input rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All States</option>
              {data?.filter_options?.states?.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="glass-input rounded-xl px-3 py-2 text-xs"
            >
              <option value="all">All Cities</option>
              {data?.filter_options?.cities?.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        }
      />

      {loading && !data && <LoadingScreen label="Analyzing penetration tiers..." />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Filtered Penetration"
              value={data.overall.overall_penetration_pct}
              suffix="%"
              decimals={3}
              subtext={`Company avg: ${data.company_overall_penetration_pct.toFixed(3)}%`}
              icon={Activity}
              accent="cyan"
            />
            <KpiCard
              label="Zero-Customer Terr."
              value={data.zero_customer_summary.territories}
              subtext={`${data.zero_customer_summary.cities} cities · ${formatNumber(data.zero_customer_summary.households_k, 1)}k HH`}
              icon={AlertCircle}
              accent="amber"
            />
            <KpiCard
              label="High-HH / Low-Pen"
              value={data.high_hh_low_pen_count}
              subtext={`HH ≥ ${data.median_household_k}k & below avg pen`}
              icon={Target}
              accent="violet"
            />
            <KpiCard
              label="Revenue / Household"
              value={data.overall.revenue_per_household}
              prefix="₹"
              decimals={2}
              subtext={`Across ${formatNumber(data.overall.total_households_k, 1)}k HH`}
              icon={TrendingUp}
              accent="emerald"
            />
          </div>

          {/* Tier legend pills */}
          <div className="flex flex-wrap gap-2.5">
            {data.tiers.map((t) => (
              <div
                key={t.tier}
                className="glass-panel rounded-xl px-3.5 py-2 flex items-center gap-2.5 text-xs"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: TIER_COLORS[t.tier] || '#38bdf8' }}
                />
                <span className="text-slate-300 font-medium">{t.tier}:</span>
                <span className="font-mono font-bold text-white">{t.territories}</span>
                <span className="text-[11px] text-slate-400">({formatNumber(t.households_k, 0)}k HH)</span>
              </div>
            ))}
          </div>

          {/* Histogram + Scatter */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Penetration Distribution
              </h2>
              <p className="text-xs text-slate-400 mb-3">
                Territory count by penetration bucket
              </p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.histogram} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="bucket" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `${v} territories (${formatNumber(entry.payload.households_k, 1)}k HH)`
                          }
                        />
                      }
                    />
                    <Bar dataKey="count" name="Territories" radius={[8, 8, 0, 0]}>
                      {data.histogram.map((b, i) => (
                        <Cell
                          key={i}
                          fill={
                            b.bucket === '0%'
                              ? '#f97316'
                              : i <= 2
                              ? '#a855f7'
                              : i === 3
                              ? '#38bdf8'
                              : '#10b981'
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
                Households vs Active Customers
              </h2>
              <p className="text-xs text-slate-400 mb-3">
                Color-coded by penetration tier — lower-right shows huge untapped potential
              </p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 16, left: -6, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis
                      type="number"
                      dataKey="households_k"
                      name="Households"
                      unit="k"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="customers"
                      name="Customers"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                    />
                    <ZAxis type="number" dataKey="demand" range={[30, 140]} name="Demand" />
                    <ReferenceLine x={data.median_household_k} stroke="rgba(148,163,184,0.4)" strokeDasharray="4 4" />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3', stroke: 'rgba(56,189,248,0.4)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload;
                        return (
                          <div className="rounded-xl bg-[#071229]/95 border border-cyan-400/35 px-3 py-2 text-xs shadow-xl">
                            <div className="font-semibold text-white">
                              {p.territory_id} · {p.city}
                            </div>
                            <div className="text-slate-400 text-[11px] mb-1">{p.state} ({p.tier})</div>
                            <div className="font-mono space-y-0.5 text-[11px]">
                              <div>HH: <span className="text-cyan-300">{p.households_k}k</span></div>
                              <div>Customers: <span className="text-emerald-300">{formatNumber(p.customers)}</span></div>
                              <div>Penetration: <span className="text-white">{p.penetration_pct.toFixed(3)}%</span></div>
                              <div>Demand: <span className="text-violet-300">{p.demand}</span></div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Scatter data={data.scatter} name="Territories">
                      {data.scatter.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={getPenetrationColor(entry.penetration_pct)}
                          fillOpacity={0.78}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Top 10 Highest & Lowest Cities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Top 10 Highest Penetration Cities
              </h2>
              <p className="text-xs text-slate-400 mb-3">Mature high-adoption markets</p>
              <div className="h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.top_10_highest_cities}
                    layout="vertical"
                    margin={{ top: 2, right: 16, left: 16, bottom: 2 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} unit="%" axisLine={false} />
                    <YAxis dataKey="city" type="category" width={95} tick={{ fill: '#e2e8f0', fontSize: 11 }} axisLine={false} />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `${Number(v).toFixed(3)}% (${formatNumber(entry.payload.customers)} cust)`
                          }
                        />
                      }
                    />
                    <Bar dataKey="penetration_pct" name="Penetration (%)" fill="#10b981" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-base text-white">
                Lowest Penetration Cities (Largest Untapped)
              </h2>
              <p className="text-xs text-slate-400 mb-3">Sorted by penetration ascending, households descending</p>
              <div className="overflow-x-auto max-h-[290px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-[#08152f]">
                    <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-white/10">
                      <th className="py-2 pr-3">City</th>
                      <th className="py-2 px-2 text-right">HH (k)</th>
                      <th className="py-2 px-2 text-right">Pen. %</th>
                      <th className="py-2 px-2 text-right">Demand</th>
                      <th className="py-2 pl-2 text-right">Comp.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {data.top_10_lowest_cities.map((c) => (
                      <tr key={`${c.city}-${c.state}`} className="hover:bg-orange-500/[0.06]">
                        <td className="py-2 pr-3">
                          <div className="font-medium text-white">{c.city}</div>
                          <div className="text-[10px] text-slate-400">{c.state} · {c.territories}t</div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-cyan-300">{c.households_k.toFixed(1)}</td>
                        <td className="py-2 px-2 text-right font-mono text-orange-300">{c.penetration_pct.toFixed(2)}%</td>
                        <td className="py-2 px-2 text-right font-mono text-violet-300">{c.avg_demand.toFixed(1)}</td>
                        <td className="py-2 pl-2 text-right font-mono text-slate-300">{c.avg_competitors.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          </div>

          {/* Zero-Customer Cities Table */}
          <GlassCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-display font-semibold text-base text-white">
                  Zero-Customer Territory & City Analysis
                </h2>
                <p className="text-xs text-slate-400">
                  {data.zero_customer_summary.territories} territories across {data.zero_customer_summary.cities} unserved cities hold{' '}
                  <strong className="text-orange-300">{formatNumber(data.zero_customer_summary.households_k, 1)}k households</strong>{' '}
                  with avg demand {data.zero_customer_summary.avg_demand}/100 and avg {data.zero_customer_summary.avg_competitors} competitors.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">City</th>
                    <th className="py-2.5 px-3">State</th>
                    <th className="py-2.5 px-3">Region</th>
                    <th className="py-2.5 px-3 text-right">Territories</th>
                    <th className="py-2.5 px-3 text-right">Households (k)</th>
                    <th className="py-2.5 px-3 text-right">Avg Demand</th>
                    <th className="py-2.5 pl-3 text-right">Avg Competitors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.zero_customer_summary.top_cities.map((c) => (
                    <tr key={`${c.city}-${c.state}`} className="hover:bg-white/[0.04]">
                      <td className="py-2.5 pr-3 font-semibold text-white">{c.city}</td>
                      <td className="py-2.5 px-3 text-slate-300">{c.state}</td>
                      <td className="py-2.5 px-3 text-slate-400">{c.region}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-200">{c.territories}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-cyan-300">{c.households_k.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-violet-300">{c.avg_demand.toFixed(1)}</td>
                      <td className="py-2.5 pl-3 text-right font-mono text-slate-300">{c.avg_competitors.toFixed(1)}</td>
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
