import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

function useCountUp(target, duration = 850) {
  const [val, setVal] = useState(0);

  useEffect(() => {
    const num = Number(target);
    if (!Number.isFinite(num)) {
      setVal(0);
      return;
    }
    let start = null;
    let rafId;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(num * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return val;
}

const ACCENTS = {
  cyan: 'from-cyan-500/25 to-sky-500/10 text-cyan-300 border-cyan-400/25',
  violet: 'from-violet-500/25 to-fuchsia-500/10 text-violet-300 border-violet-400/25',
  emerald: 'from-emerald-500/25 to-teal-500/10 text-emerald-300 border-emerald-400/25',
  amber: 'from-amber-500/25 to-orange-500/10 text-amber-300 border-amber-400/25',
  blue: 'from-blue-500/25 to-indigo-500/10 text-blue-300 border-blue-400/25',
};

export default function KpiCard({
  label,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  subtext,
  icon: Icon,
  accent = 'cyan',
  delay = 0,
}) {
  const animated = useCountUp(value);
  const formatted = `${prefix}${animated.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-slate-400">
          {label}
        </span>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${ACCENTS[accent] || ACCENTS.cyan}`}
          >
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div>
        <div className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white tabular-nums">
          {formatted}
        </div>
        {subtext && <p className="text-xs text-slate-400 mt-1 leading-snug">{subtext}</p>}
      </div>

      {/* Subtle corner sheen */}
      <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-cyan-400/5 blur-2xl pointer-events-none" />
    </motion.div>
  );
}
