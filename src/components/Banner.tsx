/** An original, generic Gulf-city skyline for page headers: towers, palms and a domed hall (no landmark, no flag). */
export function SkylineBanner({ className = "" }: { className?: string }) {
  const towers = [
    [40, 70, 26], [72, 52, 18], [96, 88, 22], [124, 60, 16], [146, 104, 24], [176, 74, 18],
    [200, 120, 20], [226, 82, 26], [258, 96, 16], [280, 64, 22], [308, 110, 18], [332, 78, 24],
  ] as const;
  return (
    <svg viewBox="0 0 760 150" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff7ed" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffedd5" />
        </linearGradient>
        <linearGradient id="tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#93c5fd" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="towerFar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dbeafe" />
          <stop offset="100%" stopColor="#bfdbfe" />
        </linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      <rect width="760" height="150" fill="url(#sky)" />
      <circle cx="640" cy="52" r="26" fill="#fdba74" opacity="0.55" />
      {/* far towers */}
      {towers.map(([x, h, w]) => (
        <rect key={`f${x}`} x={x + 230} y={128 - h * 0.7} width={w} height={h * 0.7} rx="3" fill="url(#towerFar)" />
      ))}
      {/* near towers with windows */}
      {towers.map(([x, h, w]) => (
        <g key={`n${x}`}>
          <rect x={x} y={128 - h} width={w} height={h} rx="3" fill="url(#tower)" />
          {Array.from({ length: Math.floor(h / 14) }, (_, i) => (
            <rect key={i} x={x + 4} y={128 - h + 8 + i * 14} width={w - 8} height="3" rx="1.5" fill="#eff6ff" opacity="0.6" />
          ))}
        </g>
      ))}
      {/* a low domed hall with arches (generic) */}
      <g transform="translate(470 0)">
        <path d="M10 128 Q90 84 170 128 Z" fill="#e2e8f0" />
        <path d="M10 128 Q90 84 170 128" fill="none" stroke="#94a3b8" strokeWidth="2" />
        {[40, 70, 100, 130].map((x) => (
          <path key={x} d={`M${x} 128 v-8 a7 7 0 0 1 14 0 v8`} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
        ))}
      </g>
      {/* palms */}
      {[400, 430, 690, 720].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 84 : 78})`}>
          <path d="M0 50 Q-2 25 2 0" stroke="#a16207" strokeWidth="3" fill="none" />
          {[-60, -25, 10, 45, 80].map((angle) => (
            <path key={angle} d="M2 0 q16 -6 26 6" stroke="#16a34a" strokeWidth="3" fill="none" strokeLinecap="round" transform={`rotate(${angle} 2 0)`} />
          ))}
        </g>
      ))}
      <rect y="128" width="760" height="22" fill="url(#water)" />
    </svg>
  );
}

/** An eight-pointed-star lattice (a classic Arabic geometric pattern), tiled and faint. */
export function StarPattern({ className = "", color = "#7c3aed", opacity = 0.12 }: { className?: string; color?: string; opacity?: number }) {
  const id = `star-${color.replace("#", "")}`;
  return (
    <svg className={className} aria-hidden="true">
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <g fill="none" stroke={color} strokeWidth="1.2" opacity={opacity}>
            {/* eight-pointed star: two squares, one turned 45° */}
            <rect x="16" y="16" width="24" height="24" />
            <rect x="16" y="16" width="24" height="24" transform="rotate(45 28 28)" />
            <circle cx="28" cy="28" r="5" />
            {/* links to the neighbouring stars */}
            <path d="M28 0 V11 M28 45 V56 M0 28 H11 M45 28 H56" />
            <path d="M0 0 L8 8 M56 0 L48 8 M0 56 L8 48 M56 56 L48 48" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Siraj's lantern with a soft, slowly breathing glow. */
export function GlowingLantern({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`} aria-hidden="true">
      <span className="absolute h-40 w-40 animate-pulse rounded-full bg-amber-300/40 blur-3xl" />
      <span className="absolute h-24 w-24 rounded-full bg-orange-400/30 blur-2xl" />
      <img src="/lantern.png" alt="" className="relative h-36 w-28 object-contain drop-shadow-[0_10px_25px_rgba(234,88,12,0.35)]" />
    </div>
  );
}
