import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  FileDown,
  FileText,
  Globe2,
  LayoutDashboard,
  MapPin,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { api, triggerDownload } from '../services/api';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Executive Overview', icon: LayoutDashboard, badge: '01' },
  { to: '/territories', label: 'Territory Explorer', icon: MapPin, badge: '02' },
  { to: '/regional-analysis', label: 'Regional Analysis', icon: Globe2, badge: '03' },
  { to: '/penetration', label: 'Market Penetration', icon: Activity, badge: '04' },
  { to: '/geospatial-map', label: 'Geospatial Map', icon: Radio, badge: '05' },
  { to: '/expansion', label: 'Expansion Analysis', icon: Sparkles, badge: '06' },
  { to: '/insights', label: 'Insights & Report', icon: FileText, badge: '07' },
];

export default function Sidebar({ open, onClose }) {
  const handlePdfDownload = () => {
    triggerDownload(
      api.exportUrl({ format: 'pdf', scope: 'report' }),
      'zephyrlink-spatial-analysis-report.pdf'
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-[264px] glass-panel border-r border-white/10 rounded-none flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="px-5 pt-5 pb-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-violet-600 flex items-center justify-center shadow-[0_0_22px_rgba(34,211,238,0.4)]">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display font-bold text-[15px] tracking-tight text-white leading-tight">
                Zephyrlink
              </div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-300/90 font-semibold">
                GeoIntelligence
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] uppercase tracking-[0.16em] text-slate-400 font-semibold">
            Analytics Suite
          </div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 relative ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500/20 via-sky-500/12 to-violet-500/15 text-white border border-cyan-400/35 shadow-[0_0_18px_rgba(34,211,238,0.12)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-400 to-violet-500" />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-cyan-300' : 'text-slate-400 group-hover:text-cyan-300'
                    }`}
                  />
                  <span className="flex-1 truncate">{label}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      isActive ? 'text-cyan-300' : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  >
                    {badge}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Dataset Status + PDF Export */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-[#07142e]/80 border border-white/10 p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Active Dataset</span>
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
            <div className="text-xs font-mono text-slate-200 mt-1 truncate">
              211 Terr. · 76 Cities · 6 Regions
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Workora Task 4 · Geospatial
            </div>
          </div>

          <button
            onClick={handlePdfDownload}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 hover:from-cyan-400 hover:to-violet-500 text-xs font-semibold text-white shadow-[0_6px_22px_rgba(56,189,248,0.28)] transition-all active:scale-[0.98]"
          >
            <FileDown className="w-4 h-4" />
            Export PDF Report
          </button>
        </div>
      </aside>
    </>
  );
}
