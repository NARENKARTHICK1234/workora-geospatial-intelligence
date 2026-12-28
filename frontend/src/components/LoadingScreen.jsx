import { AlertTriangle, RefreshCw } from 'lucide-react';

export function LoadingScreen({ label = 'Loading geospatial intelligence...' }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[340px] gap-4 py-16">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-2 border-cyan-500/20" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-cyan-400 border-r-violet-400 animate-spin" />
        <div className="absolute inset-2.5 rounded-full border-2 border-transparent border-b-sky-300 animate-spin [animation-direction:reverse] [animation-duration:1.4s]" />
        <div className="absolute inset-[22px] rounded-full bg-cyan-400/80 shadow-[0_0_16px_rgba(34,211,238,0.9)]" />
      </div>
      <p className="text-sm text-slate-300 font-medium tracking-wide">{label}</p>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="glass-panel rounded-2xl border border-rose-500/35 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-rose-500/20 text-rose-300">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-rose-200">Unable to load data</h3>
          <p className="text-xs text-slate-300 mt-1">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 text-xs font-medium text-rose-100 flex items-center gap-1.5 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}
