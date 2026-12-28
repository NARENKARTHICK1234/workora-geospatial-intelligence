import {
  Activity,
  Building2,
  Database,
  IndianRupee,
  Layers,
  MapPin,
  TrendingUp,
  Users,
} from 'lucide-react';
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
import { Link } from 'react-router-dom';
import executiveBg from '../assets/backgrounds/executive-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import KpiCard from '../components/KpiCard';
import ChartTooltip from '../components/ChartTooltip';
import IndiaOverview3D from '../components/IndiaOverview3D';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatNumber } from '../services/api';

const PIE_COLORS = ['#22d3ee', '#38bdf8', '#818cf8', '#a855f7', '#06b6d4', '#f472b6'];

export default function ExecutiveOverview() {
  const { data, loading, error, refetch } = useApi(() => api.getOverview(), []);

  return (
    <>
      <PageBackdrop
        image={executiveBg}
        position="50% 42%"
        overlay="from-[#040914]/76 via-[#050d20]/58 to-[#040914]/88"
        accentColor="rgba(34, 211, 238, 0.24)"
        parallaxStrength={18}
        particleCount={18}
      />

      <PageHeader
        eyebrow="Page 01 · Executive Overview"
        title="Zephyrlink Fibre National Footprint"
        description="End-to-end geospatial summary of 211 cleaned sales territories across India — tracking household reach, active subscriber penetration, revenue concentration, and regional balance."
        actions={
          <>
            <Link
              to="/geospatial-map"
              className="px-4 py-2 rounded-xl glass-panel border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15 transition"
            >
              Open Live India Map
            </Link>
            <Link
              to="/expansion"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 text-xs font-semibold text-white hover:opacity-95 transition shadow-cyanGlow"
            >
              View Top 3 Expansion Areas
            </Link>
          </>
        }
      />

      {loading && <LoadingScreen label="Aggregating executive KPIs..." />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/* 8 Required KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Total Raw Records"
              value={data.kpis.total_raw_records}
              subtext={`${data.kpis.duplicates_removed} exact duplicates removed`}
              icon={Database}
              accent="blue"
              delay={0.02}
            />
            <KpiCard
              label="Cleaned Territories"
              value={data.kpis.cleaned_territories}
              subtext={`${data.kpis.mapped_records} mapped with India coords`}
              icon={Layers}
              accent="cyan"
              delay={0.05}
            />
            <KpiCard
              label="Unique Cities"
              value={data.kpis.unique_cities}
              subtext={`Across ${data.kpis.unique_states} states & 6 regions`}
              icon={Building2}
              accent="violet"
              delay={0.08}
            />
            <KpiCard
              label="Total Households"
              value={data.kpis.total_households_k}
              suffix="k"
              decimals={1}
              subtext={`${formatNumber(data.kpis.total_households)} addressable homes`}
              icon={MapPin}
              accent="blue"
              delay={0.11}
            />
            <KpiCard
              label="Active Customers"
              value={data.kpis.active_customers}
              subtext={`${data.kpis.zero_customer_territories} zero-customer territories`}
              icon={Users}
              accent="emerald"
              delay={0.14}
            />
            <KpiCard
              label="Overall Penetration"
              value={data.kpis.overall_penetration_pct}
              suffix="%"
              decimals={3}
              subtext="Computed from aggregated totals"
              icon={Activity}
              accent="amber"
              delay={0.17}
            />
            <KpiCard
              label="Total Annual Revenue"
              value={data.kpis.total_revenue_cr}
              prefix="₹"
              suffix=" Cr"
              decimals={2}
              subtext={`Top 8 metros drive ${data.kpis.top8_metro_revenue_share_pct}%`}
              icon={IndianRupee}
              accent="cyan"
              delay={0.2}
            />
            <KpiCard
              label="Revenue / Household"
              value={data.kpis.revenue_per_household}
              prefix="₹"
              decimals={2}
              subtext={`₹${formatNumber(data.kpis.avg_revenue_per_customer)} ARPU/customer`}
              icon={TrendingUp}
              accent="violet"
              delay={0.23}
            />
          </div>

          {/* 3D India Overview + Footprint Summary */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <GlassCard className="xl:col-span-7 p-5" delay={0.1}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="font-display font-semibold text-base text-white">
                    3D Holographic India Footprint
                  </h2>
                  <p className="text-xs text-slate-400">
                    All {data.kpis.unique_cities} real city coordinates projected with hub fiber links · Hover a node for metrics
                  </p>
                </div>
                <span className="text-[11px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-2.5 py-1 rounded-full">
                  Bubble = Households
                </span>
              </div>
              <IndiaOverview3D cityPoints={data.city_points} />
            </GlassCard>

            <GlassCard className="xl:col-span-5 p-5 flex flex-col justify-between gap-4" delay={0.14}>
              <div>
                <h2 className="font-display font-semibold text-base text-white">
                  Household Distribution by Region
                </h2>
                <p className="text-xs text-slate-400 mb-2">Share of 32.2M total addressable households</p>
                <div className="h-[225px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.regions}
                        dataKey="households_k"
                        nameKey="region"
                        innerRadius={56}
                        outerRadius={88}
                        paddingAngle={3}
                        stroke="rgba(4,9,20,0.8)"
                        strokeWidth={2}
                      >
                        {data.regions.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={
                          <ChartTooltip
                            formatter={(v, _, entry) =>
                              `${Number(v).toLocaleString('en-IN')}k (${entry.payload.household_share_pct}%)`
                            }
                          />
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', color: '#cbd5e1' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quick footprint stats */}
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs">
                <div className="rounded-xl bg-white/[0.04] p-3">
                  <div className="text-slate-400 text-[11px]">Active vs Untapped Cities</div>
                  <div className="font-display font-bold text-lg text-white mt-0.5">
                    {data.footprint_summary.cities_with_active_service}{' '}
                    <span className="text-slate-400 font-normal text-xs">active /</span>{' '}
                    <span className="text-orange-400">{data.footprint_summary.cities_with_zero_customers}</span>{' '}
                    <span className="text-slate-400 font-normal text-xs">zero</span>
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-3">
                  <div className="text-slate-400 text-[11px]">Penetration Gap</div>
                  <div className="font-display font-bold text-sm text-white mt-1">
                    <span className="text-emerald-400">{data.footprint_summary.highest_penetration_region}</span>
                    <span className="text-slate-400"> vs </span>
                    <span className="text-violet-300">{data.footprint_summary.lowest_penetration_region}</span>
                  </div>
                </div>
              </div>
            </GlassCard>
          </div>

          {/* Revenue by Region + Penetration Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5" delay={0.18}>
              <h2 className="font-display font-semibold text-base text-white">Annual Revenue by Region</h2>
              <p className="text-xs text-slate-400 mb-4">Total yearly broadband billing in ₹ Crore</p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="region" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} unit=" Cr" />
                    <Tooltip content={<ChartTooltip formatter={(v) => `₹${Number(v).toFixed(2)} Cr`} />} />
                    <Bar dataKey="revenue_cr" name="Revenue (₹ Cr)" radius={[8, 8, 0, 0]}>
                      {data.regions.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5" delay={0.22}>
              <h2 className="font-display font-semibold text-base text-white">
                Regional Penetration Comparison
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                Aggregated Customers ÷ Households vs Company Average ({data.kpis.overall_penetration_pct.toFixed(3)}%)
              </p>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.regions} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="region" tick={{ fill: '#cbd5e1', fontSize: 11 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} unit="%" />
                    <Tooltip content={<ChartTooltip formatter={(v) => `${Number(v).toFixed(3)}%`} />} />
                    <ReferenceLine
                      y={data.kpis.overall_penetration_pct}
                      stroke="#f97316"
                      strokeDasharray="5 4"
                      label={{ value: 'Avg', fill: '#fdba74', fontSize: 10, position: 'right' }}
                    />
                    <Bar dataKey="penetration_pct" name="Penetration (%)" radius={[8, 8, 0, 0]}>
                      {data.regions.map((r, i) => (
                        <Cell
                          key={i}
                          fill={r.penetration_pct >= data.kpis.overall_penetration_pct ? '#10b981' : '#a855f7'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Customers by State + Top 10 Cities by Revenue */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5" delay={0.25}>
              <h2 className="font-display font-semibold text-base text-white">Customers by State (Top 15)</h2>
              <p className="text-xs text-slate-400 mb-4">Active broadband subscribers by official state/UT</p>
              <div className="h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.customers_by_state}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 26, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} />
                    <YAxis
                      dataKey="state"
                      type="category"
                      width={98}
                      tick={{ fill: '#e2e8f0', fontSize: 11 }}
                      axisLine={false}
                    />
                    <Tooltip content={<ChartTooltip formatter={(v) => formatNumber(v)} />} />
                    <Bar dataKey="customers" name="Active Customers" fill="#38bdf8" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5" delay={0.28}>
              <h2 className="font-display font-semibold text-base text-white">Top 10 Cities by Revenue</h2>
              <p className="text-xs text-slate-400 mb-4">
                Core metros account for {data.kpis.top8_metro_revenue_share_pct}% (top 8) of company revenue
              </p>
              <div className="h-[340px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.top_cities_by_revenue}
                    layout="vertical"
                    margin={{ top: 4, right: 18, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} unit=" Cr" />
                    <YAxis
                      dataKey="city"
                      type="category"
                      width={86}
                      tick={{ fill: '#e2e8f0', fontSize: 11 }}
                      axisLine={false}
                    />
                    <Tooltip content={<ChartTooltip formatter={(v) => `₹${Number(v).toFixed(2)} Cr`} />} />
                    <Bar dataKey="revenue_cr" name="Revenue (₹ Cr)" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </>
  );
}
