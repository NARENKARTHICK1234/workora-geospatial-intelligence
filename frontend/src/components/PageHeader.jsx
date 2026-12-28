import { motion } from 'framer-motion';

export default function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6"
    >
      <div className="space-y-1.5">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-300">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            {eyebrow}
          </div>
        )}
        <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-white">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-slate-300/90 max-w-3xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </motion.div>
  );
}
