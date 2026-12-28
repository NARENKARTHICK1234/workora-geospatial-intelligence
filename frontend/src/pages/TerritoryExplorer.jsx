import { useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Search,
  RotateCcw,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import territoryBg from '../assets/backgrounds/territory-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import ChartTooltip from '../components/ChartTooltip';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatINR, formatNumber, triggerDownload } from '../services/api';

const SORT_OPTIONS = [
  { value: 'annual_revenue_inr', label: 'Annual Revenue' },
  { value: 'households_k', label: 'Households (k)' },
  { value: 'penetration_pct', label: 'Penetration (%)' },
  { value: 'active_customers', label: 'Active Customers' },
  { value: 'search_demand', label: 'Search Demand' },
  { value: 'competitors', label: 'Competitors' },
];

export default function TerritoryExplorer() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [region, setRegion] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('annual_revenue_inr');
  const [sortDir, setSortDir] = useState('desc');
  const [zeroOnly, setZeroOnly] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 260);
    return () => clearTimeout(t);
  }, [search]);

  const queryParams = {
    search: debouncedSearch,
    region,
    state: stateFilter,
    sort_by: sortBy,
    sort_dir: sortDir,
    zero_only: zeroOnly ? 'true' : undefined,
    page,
    page_size: pageSize,
  };

  const { data, loading, error, refetch } = useApi(
    () => api.getTerritories(queryParams),
    [debouncedSearch, region, stateFilter, sortBy, sortDir, zeroOnly, page]
  );

  const handleReset = () => {
    setSearch('');
    setDebouncedSearch('');
    setRegion('all');
    setStateFilter('all');
    setSortBy('annual_revenue_inr');
    setSortDir('desc');
    setZeroOnly(false);
    setPage(1);
  };

  const handleExport = () => {
    triggerDownload(
      api.exportUrl({
        format: 'csv',
        scope: 'territories',
        search: debouncedSearch,
        region,
        state: stateFilter,
        zero_only: zeroOnly ? 'true' : undefined,
      }),
      'zephyrlink_territories_filtered.csv'
    );
  };

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  return (
    <>
      <PageBackdrop
        image={territoryBg}
        position="50% 35%"
        overlay="from-[#040914]/82 via-[#050d20]/70 to-[#040914]/90"
        accentColor="rgba(99, 102, 241, 0.25)"
        parallaxStrength={16}
        particleCount={14}
      />

      <PageHeader
        eyebrow="Page 02 · Territory Explorer"
        title="Individual Sales Territory Intelligence"
        description="Search, filter, sort, and audit all 211 cleaned Zephyrlink territories — including postal validation status, coordinate provenance, demand index, income index, and competitive pressure."
        actions={
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-xs font-semibold text-white shadow-cyanGlow transition"
          >
            <Download className="w-4 h-4" />
            Export Filtered CSV
          </button>
        }
      />

      {/* Filter Toolbar */}
      <GlassCard className="p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Territory ID, city, state, or PIN..."
              className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setPage(1);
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
              setPage(1);
            }}
            className="glass-input rounded-xl px-3 py-2 text-xs"
          >
            <option value="all">All States</option>
            {data?.filter_options?.states?.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="glass-input rounded-xl px-3 py-2 text-xs"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>Sort: {o.label}</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              className="flex-1 glass-input rounded-xl px-2.5 py-2 text-xs flex items-center justify-center gap-1 hover:border-cyan-400/50"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-300" />
              {sortDir === 'desc' ? 'High→Low' : 'Low→High'}
            </button>
            <button
              onClick={handleReset}
              className="p-2 glass-input rounded-xl text-slate-300 hover:text-cyan-300 hover:border-cyan-400/50"
              title="Reset filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-3 border-t border-white/10 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white">
            <input
              type="checkbox"
              checked={zeroOnly}
              onChange={(e) => {
                setZeroOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded accent-cyan-400"
            />
            <Filter className="w-3.5 h-3.5 text-orange-400" />
            Show zero-customer territories only
          </label>

          {data?.summary && (
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-300">
              <span>Match: <strong className="text-white">{data.total}</strong> terr.</span>
              <span>HH: <strong className="text-cyan-300">{formatNumber(data.summary.total_households_k, 1)}k</strong></span>
              <span>Cust: <strong className="text-emerald-300">{formatNumber(data.summary.active_customers)}</strong></span>
              <span>Pen: <strong className="text-violet-300">{data.summary.overall_penetration_pct.toFixed(3)}%</strong></span>
              <span>Rev: <strong className="text-white">₹{data.summary.total_revenue_cr.toFixed(2)} Cr</strong></span>
            </div>
          )}
        </div>
      </GlassCard>

      {error && <ErrorBanner message={error} onRetry={refetch} />}
      {loading && !data && <LoadingScreen label="Loading territories..." />}

      {data && (
        <div className="space-y-5">
          {/* Performance Charts for Filtered Slice */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-sm text-white">
                Top Filtered Territories by Annual Revenue
              </h2>
              <p className="text-xs text-slate-400 mb-3">Revenue in ₹ Crore</p>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.top_by_revenue} margin={{ top: 4, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="territory_id" tick={{ fill: '#cbd5e1', fontSize: 10 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `₹${Number(v).toFixed(2)} Cr (${entry.payload.city})`
                          }
                        />
                      }
                    />
                    <Bar dataKey="annual_revenue_cr" name="Revenue (₹ Cr)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h2 className="font-display font-semibold text-sm text-white">
                Top Filtered Territories by Household Size
              </h2>
              <p className="text-xs text-slate-400 mb-3">Addressable households in thousands</p>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.top_by_households} margin={{ top: 4, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="territory_id" tick={{ fill: '#cbd5e1', fontSize: 10 }} axisLine={false} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} />
                    <Tooltip
                      content={
                        <ChartTooltip
                          formatter={(v, _, entry) =>
                            `${Number(v).toFixed(1)}k HH (${entry.payload.city})`
                          }
                        />
                      }
                    />
                    <Bar dataKey="households_k" name="Households (k)" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>
          </div>

          {/* Interactive Data Table */}
          <GlassCard className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.03] text-[11px] uppercase tracking-wider text-slate-400">
                    {[
                      { key: 'territory_id', label: 'ID' },
                      { key: 'city', label: 'City & State' },
                      { key: 'postal_code', label: 'PIN', sortable: false },
                      { key: 'households_k', label: 'HH (k)', align: 'right' },
                      { key: 'active_customers', label: 'Customers', align: 'right' },
                      { key: 'penetration_pct', label: 'Pen. %', align: 'right' },
                      { key: 'annual_revenue_inr', label: 'Revenue', align: 'right' },
                      { key: 'competitors', label: 'Comp.', align: 'right' },
                      { key: 'search_demand', label: 'Demand', align: 'right' },
                      { key: 'avg_income_index', label: 'Income Idx', align: 'right' },
                    ].map((col) => (
                      <th
                        key={col.key}
                        onClick={col.sortable === false ? undefined : () => toggleSort(col.key)}
                        className={`px-3.5 py-3 font-semibold whitespace-nowrap ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        } ${col.sortable === false ? '' : 'cursor-pointer hover:text-cyan-300'}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          {sortBy === col.key && (
                            <span className="text-cyan-400">{sortDir === 'desc' ? '↓' : '↑'}</span>
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.items.map((row) => (
                    <tr
                      key={row.territory_id}
                      className="hover:bg-cyan-500/[0.06] transition-colors"
                    >
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                        {row.territory_id}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="font-medium text-white">{row.city}</div>
                        <div className="text-[11px] text-slate-400">
                          {row.state} · <span className="text-slate-500">{row.region}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] border ${
                            row.postal_status.startsWith('Valid')
                              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                              : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                          }`}
                          title={row.postal_status}
                        >
                          {row.postal_code || 'MISSING'}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-200">
                        {row.households_k.toFixed(1)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-200">
                        {formatNumber(row.active_customers)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            row.penetration_pct === 0
                              ? 'bg-orange-500/15 text-orange-300'
                              : row.penetration_pct < 0.15
                              ? 'bg-purple-500/15 text-purple-300'
                              : row.penetration_pct < 0.3
                              ? 'bg-sky-500/15 text-sky-300'
                              : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {row.penetration_pct.toFixed(3)}%
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-white whitespace-nowrap">
                        {formatINR(row.annual_revenue_inr)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-300">
                        {row.competitors}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-cyan-200">
                        {row.search_demand}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-slate-300">
                        {row.avg_income_index.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {data.items.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-slate-400">
                        No territories match the active filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/10 text-xs text-slate-300">
              <span>
                Page <strong className="text-white">{data.page}</strong> of{' '}
                <strong className="text-white">{data.total_pages}</strong> · Showing{' '}
                {data.items.length} of {data.total} territories
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg glass-input disabled:opacity-40 flex items-center gap-1 hover:border-cyan-400/50"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  disabled={page >= data.total_pages}
                  onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                  className="px-3 py-1.5 rounded-lg glass-input disabled:opacity-40 flex items-center gap-1 hover:border-cyan-400/50"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </GlassCard>
        </div>
      )}
    </>
  );
}
