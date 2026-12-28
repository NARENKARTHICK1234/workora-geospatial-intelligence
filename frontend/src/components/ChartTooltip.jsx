export default function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-xl bg-[#071229]/95 border border-cyan-400/35 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl text-xs">
      {label !== undefined && label !== null && (
        <div className="font-semibold text-slate-100 mb-1.5 border-b border-white/10 pb-1">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = formatter ? formatter(entry.value, entry.name, entry) : entry.value;
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || entry.payload?.fill || '#38bdf8' }}
                />
                {entry.name}
              </span>
              <span className="font-mono font-semibold text-white tabular-nums">{val}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
