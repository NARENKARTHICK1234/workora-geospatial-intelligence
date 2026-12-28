import { useMemo } from 'react';
import { useParallax } from '../hooks/useParallax';

export default function PageBackdrop({
  image,
  position = 'center center',
  overlay = 'from-[#040914]/80 via-[#050d20]/66 to-[#040914]/88',
  accentColor = 'rgba(34, 211, 238, 0.25)',
  particleCount = 16,
  parallaxStrength = 18,
  scale = 1.07,
}) {
  const offset = useParallax(parallaxStrength);

  const particles = useMemo(() => {
    return Array.from({ length: particleCount }).map((_, idx) => ({
      id: idx,
      left: `${(idx * 17.3 + 7) % 94}%`,
      top: `${(idx * 29.7 + 11) % 88}%`,
      size: 2 + (idx % 4),
      dur: `${9 + (idx % 7) * 2}s`,
      delay: `${-(idx * 1.4)}s`,
      isViolet: idx % 3 === 0,
    }));
  }, [particleCount]);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* Unique 3D page background image with subtle mouse parallax */}
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        <img
          src={image}
          alt=""
          className="w-full h-full object-cover bg-slow-drift"
          style={{ objectPosition: position }}
        />
      </div>

      {/* Page-specific dark readable gradient veil */}
      <div className={`absolute inset-0 bg-gradient-to-br ${overlay}`} />

      {/* Subtle ambient glow hotspot */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(620px circle at 78% 18%, ${accentColor}, transparent 68%)`,
        }}
      />

      {/* Soft vignette around edges */}
      <div
        className="absolute inset-0"
        style={{
          boxShadow: 'inset 0 0 140px rgba(2, 6, 23, 0.85)',
        }}
      />

      {/* Slow floating ambient particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle-dot"
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            '--dur': p.dur,
            '--delay': p.delay,
            background: p.isViolet ? 'rgba(167, 139, 250, 0.72)' : 'rgba(56, 189, 248, 0.72)',
            boxShadow: p.isViolet
              ? '0 0 10px rgba(167, 139, 250, 0.65)'
              : '0 0 10px rgba(56, 189, 248, 0.65)',
          }}
        />
      ))}
    </div>
  );
}
