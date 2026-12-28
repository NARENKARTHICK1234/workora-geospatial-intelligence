import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  Lightbulb,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import insightsBg from '../assets/backgrounds/insights-bg.webp';
import PageBackdrop from '../components/PageBackdrop';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import { ErrorBanner, LoadingScreen } from '../components/LoadingScreen';
import { useApi } from '../hooks/useApi';
import { api, formatNumber, triggerDownload } from '../services/api';

export default function BusinessInsights() {
  const { data, loading, error, refetch } = useApi(() => api.getInsights(), []);
  const [showAuditLog, setShowAuditLog] = useState(false);

  const downloadPdf = () =>
    triggerDownload(
      api.exportUrl({ format: 'pdf', scope: 'report' }),
      'zephyrlink-spatial-analysis-report.pdf'
    );

  return (
    <>
      <PageBackdrop
        image={insightsBg}
        position="50% 42%"
        overlay="from-[#040914]/82 via-[#050d20]/68 to-[#040914]/92"
        accentColor="rgba(56, 189, 248, 0.25)"
        parallaxStrength={16}
        particleCount={18}
      />

      <PageHeader
        eyebrow="Page 07 · Business Insights & Report"
        title="Executive Report & Expansion Strategy"
        description="Structured findings, actionable broadband expansion recommendations, full data-cleaning audit trail, limitations, and one-click PDF report matching spatial-report-template.docx."
        actions={
          <>
            <button
              onClick={() =>
                triggerDownload(
                  api.exportUrl({ format: 'csv', scope: 'cleaning' }),
                  'zephyrlink_cleaning_audit.csv'
                )
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel border border-white/15 text-xs font-medium text-slate-200 hover:border-cyan-400/40 transition"
            >
              <Download className="w-3.5 h-3.5" /> Audit CSV
            </button>
            <button
              onClick={downloadPdf}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-xs font-semibold text-white shadow-cyanGlow transition"
            >
              <FileDown className="w-4 h-4" /> Download Full PDF Report
            </button>
          </>
        }
      />

      {loading && <LoadingScreen label="Synthesizing analytical findings..." />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {data && (
        <div className="space-y-6">
          {/* Executive Summary */}
          <GlassCard className="p-6 border border-cyan-400/25">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-widest mb-2">
              <ShieldCheck className="w-4 h-4" />
              Executive Summary
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{data.executive_summary}</p>
          </GlassCard>

          {/* 3 Major Findings */}
          <div>
            <h2 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-300" />
              Three Major Business Findings
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {data.findings.map((f, idx) => (
                <GlassCard key={f.id} hover className="p-5 flex flex-col gap-3" delay={idx * 0.06}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                      {f.badge}
                    </span>
                    <span className="font-mono text-xs text-slate-400">0{idx + 1}</span>
                  </div>
                  <h3 className="font-display font-semibold text-[15px] text-white leading-snug">
                    {f.title}
                  </h3>
                  <div className="space-y-2.5 text-xs leading-relaxed">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Supporting Data</div>
                      <p className="text-slate-200 mt-0.5">{f.supporting_data}</p>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Business Significance</div>
                      <p className="text-slate-300 mt-0.5">{f.business_significance}</p>
                    </div>
                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">Suggested Action</div>
                      <p className="text-emerald-100/90 mt-0.5">{f.suggested_action}</p>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* 3 Practical Recommendations */}
          <div>
            <h2 className="font-display font-bold text-lg text-white mb-3 flex items-center gap-2">
              <Rocket className="w-5 h-5 text-violet-300" />
              Top Three Expansion Recommendations
            </h2>
            <div className="space-y-3.5">
              {data.recommendations.map((rec, idx) => (
                <GlassCard key={rec.area} className="p-5" delay={idx * 0.05}>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-400/35 mr-2">
                        {rec.priority}
                      </span>
                      <span className="font-display font-bold text-base text-white">
                        {rec.recommendation}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-2.5 py-0.5 rounded-full">
                      {rec.area}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mt-2">
                    <div className="rounded-xl bg-white/[0.03] p-3">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">Reason & Evidence</div>
                      <p className="text-slate-200 leading-relaxed">{rec.reason}</p>
                    </div>
                    <div className="rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 p-3">
                      <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold mb-1">Expected Business Benefit</div>
                      <p className="text-emerald-100/90 leading-relaxed">{rec.expected_benefit}</p>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>

          {/* Data Cleaning Audit Table */}
          <GlassCard className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display font-semibold text-base text-white">
                  Data Cleaning Summary & Audit
                </h2>
                <p className="text-xs text-slate-400">
                  {data.cleaning_summary.raw_rows} raw rows → {data.cleaning_summary.duplicates_removed} duplicates removed →{' '}
                  {data.cleaning_summary.final_clean_rows} cleaned territories ({data.cleaning_summary.mapped_records} mapped,{' '}
                  {data.cleaning_summary.unmapped_records} unmapped)
                </p>
              </div>
              <button
                onClick={() => setShowAuditLog((s) => !s)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg glass-input hover:border-cyan-400/50 text-cyan-200"
              >
                {showAuditLog ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {showAuditLog ? 'Hide' : 'Show'} Row-Level Audit Log ({data.cleaning_summary.audit_log.length} entries)
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-[10.5px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">Problem</th>
                    <th className="py-2.5 px-3 text-right">Rows</th>
                    <th className="py-2.5 px-3">Action Taken</th>
                    <th className="py-2.5 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {data.cleaning_summary.summary_table.map((row) => (
                    <tr key={row.problem} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 pr-3 font-medium text-white">{row.problem}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-cyan-300 font-semibold">{row.rows}</td>
                      <td className="py-2.5 px-3 text-slate-300">{row.action}</td>
                      <td className="py-2.5 pl-3 text-right">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                            row.severity === 'verified'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : row.severity === 'flagged'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-cyan-500/15 text-cyan-300'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {row.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {showAuditLog && (
              <div className="mt-4 pt-4 border-t border-white/10 max-h-[300px] overflow-y-auto">
                <table className="w-full text-left text-[11px] font-mono border-collapse">
                  <thead className="sticky top-0 bg-[#08152f]">
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="py-1.5 pr-2">Category</th>
                      <th className="py-1.5 px-2">Territory</th>
                      <th className="py-1.5 px-2">Original</th>
                      <th className="py-1.5 pl-2">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {data.cleaning_summary.audit_log.map((entry, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-2 text-cyan-300 whitespace-nowrap">{entry.category}</td>
                        <td className="py-1.5 px-2 text-white">{entry.territory_id}</td>
                        <td className="py-1.5 px-2 text-slate-400">{entry.original}</td>
                        <td className="py-1.5 pl-2 text-slate-200">{entry.cleaned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>

          {/* Regional Summary + Limitations */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <GlassCard className="lg:col-span-7 p-5">
              <h2 className="font-display font-semibold text-base text-white mb-3">
                Regional Performance Summary
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-white/10 text-[10px] font-sans uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-2">Region</th>
                      <th className="py-2 px-2 text-right">HH (k)</th>
                      <th className="py-2 px-2 text-right">Customers</th>
                      <th className="py-2 px-2 text-right">Pen. %</th>
                      <th className="py-2 pl-2 text-right">Rev (₹ Cr)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {data.regional_summary.map((r) => (
                      <tr key={r.region}>
                        <td className="py-2 pr-2 font-sans font-semibold text-white">{r.region}</td>
                        <td className="py-2 px-2 text-right text-slate-200">{formatNumber(r.households_k, 1)}</td>
                        <td className="py-2 px-2 text-right text-slate-200">{formatNumber(r.customers)}</td>
                        <td className="py-2 px-2 text-right text-cyan-300">{r.penetration_pct.toFixed(3)}%</td>
                        <td className="py-2 pl-2 text-right text-emerald-300">₹{r.revenue_cr.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>

            <GlassCard className="lg:col-span-5 p-5 border border-amber-400/20">
              <h2 className="font-display font-semibold text-base text-amber-200 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Limitations of the Analysis
              </h2>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                {data.limitations.map((lim, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          </div>
        </div>
      )}
    </>
  );
}
