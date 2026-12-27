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

/* ------------------------------------------------------------------ */
/* Luxury header: interlaced pattern, skyline over water, a lattice   */
/* dome, palms, purple-and-gold waves. Pure SVG, no image files.      */
/* ------------------------------------------------------------------ */

const WATER = 190;

function Palm({ x, h, lean = 0, scale = 1 }: { x: number; h: number; lean?: number; scale?: number }) {
  const topX = x + lean;
  const topY = WATER - h;
  const fronds = [-160, -130, -100, -70, -40, -15, 15, 40, 70, 100, 130, 160];
  return (
    <g>
      <path d={`M${x} ${WATER} Q ${x + lean * 0.2} ${WATER - h * 0.55} ${topX} ${topY}`} stroke="#7a5a32" strokeWidth={4 * scale} fill="none" strokeLinecap="round" />
      {fronds.map((a, i) => {
        const r = (a * Math.PI) / 180;
        const len = 34 * scale * (Math.abs(a) > 120 ? 0.85 : 1);
        const ex = topX + Math.sin(r) * len;
        const ey = topY - Math.cos(r) * len * 0.55 + Math.abs(Math.sin(r)) * 18 * scale;
        const cx = topX + Math.sin(r) * len * 0.5;
        const cy = topY - 14 * scale;
        return <path key={i} d={`M${topX} ${topY} Q ${cx} ${cy} ${ex} ${ey} Q ${cx} ${cy + 7 * scale} ${topX} ${topY + 2}`} fill={i % 2 ? "#2f8a3e" : "#3fa34d"} />;
      })}
    </g>
  );
}

const TOWERS: Array<[number, number, number, number]> = [
  // x, width, height, slant
  [300, 16, 52, 0], [318, 20, 74, 8], [420, 16, 46, 0], [438, 22, 112, 14], [462, 18, 86, 6],
  [520, 16, 56, 0], [538, 20, 78, 6], [590, 16, 50, 0], [608, 20, 72, 5], [630, 22, 98, 12],
  [672, 18, 64, 4], [692, 22, 116, 16],
];
const FAR_TOWERS: Array<[number, number]> = [[285, 30], [350, 40], [395, 34], [500, 38], [570, 34], [655, 40], [725, 30]];

function Towers({ reflect = false }: { reflect?: boolean }) {
  return (
    <g transform={reflect ? `translate(0 ${WATER * 2}) scale(1 -1)` : undefined} opacity={reflect ? 0.22 : 1}>
      {FAR_TOWERS.map(([x, h], i) => (
        <rect key={`f${i}`} x={x} y={WATER - h} width={14} height={h} fill="#c7c2f3" />
      ))}
      {TOWERS.map(([x, w, h, s], i) => (
        <g key={i}>
          <path d={`M${x} ${WATER} V${WATER - h + s} L${x + w} ${WATER - h} V${WATER} Z`} fill="url(#lb-tower)" />
          <path d={`M${x + w * 0.55} ${WATER} V${WATER - h + s * 0.45} L${x + w} ${WATER - h} V${WATER} Z`} fill="#ffffff" opacity="0.18" />
          <rect x={x} y={WATER - h + s} width={w} height={h - s} fill="url(#lb-windows)" />
        </g>
      ))}
    </g>
  );
}

function Dome() {
  return (
    <g>
      <rect x="790" y="172" width="170" height="16" fill="#efeaf8" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={800 + i * 16} y="175" width="7" height="12" fill="#d6cfea" />
      ))}
      <path d="M740 174 Q 875 96 1010 174 Z" fill="#6f6c9e" />
      <path d="M740 174 Q 875 96 1010 174 Z" fill="url(#lb-lattice)" />
      <path d="M740 174 Q 875 96 1010 174 Z" fill="url(#lb-domeshine)" />
      <rect x="725" y="187" width="300" height="4" rx="2" fill="#ffffff" />
    </g>
  );
}

export function LuxuryBanner({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1600 240" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="lb-sky" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fdf3e3" />
          <stop offset="0.35" stopColor="#f3ecff" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <linearGradient id="lb-tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b67e6" />
          <stop offset="1" stopColor="#8f86f2" />
        </linearGradient>
        <pattern id="lb-windows" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="1" fill="#ffffff" opacity="0.18" />
        </pattern>
        <pattern id="lb-lattice" width="8" height="8" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#ffffff" strokeWidth="0.7" opacity="0.8">
            <rect x="2" y="2" width="4" height="4" />
            <rect x="2" y="2" width="4" height="4" transform="rotate(45 4 4)" />
          </g>
        </pattern>
        <linearGradient id="lb-domeshine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#4c3d8f" stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id="lb-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9c3f2" />
          <stop offset="1" stopColor="#e9e5fb" />
        </linearGradient>
        <linearGradient id="lb-wave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="lb-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f59e0b" />
          <stop offset="0.5" stopColor="#fde68a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="lb-fade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.63" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.72" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="lb-scene">
          <rect width="1600" height="240" fill="url(#lb-fade)" />
        </mask>
        <linearGradient id="lb-patfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.75" stopColor="#fff" stopOpacity="0.15" />
        </linearGradient>
        <mask id="lb-patmask">
          <rect width="1600" height="240" fill="url(#lb-patfade)" />
        </mask>
        <pattern id="lb-interlace" width="80" height="80" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#7c3aed" strokeWidth="1.4" opacity="0.22">
            <rect x="22" y="22" width="36" height="36" />
            <rect x="22" y="22" width="36" height="36" transform="rotate(45 40 40)" />
            <circle cx="40" cy="40" r="9" />
            <path d="M40 0 V14 M40 66 V80 M0 40 H14 M66 40 H80" />
            <path d="M0 0 L15 15 M80 0 L65 15 M0 80 L15 65 M80 80 L65 65" />
            <path d="M0 14 Q 14 14 14 0 M66 0 Q 66 14 80 14 M0 66 Q 14 66 14 80 M80 66 Q 66 66 66 80" />
          </g>
        </pattern>
        <radialGradient id="lb-glow" cx="0.08" cy="0.45" r="0.25">
          <stop offset="0" stopColor="#fbbf24" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1600" height="240" fill="url(#lb-sky)" />
      <rect width="1600" height="240" fill="url(#lb-interlace)" mask="url(#lb-patmask)" />
      <rect width="1600" height="240" fill="url(#lb-glow)" />

      <g mask="url(#lb-scene)">
        <rect x="0" y={WATER} width="1600" height={240 - WATER} fill="url(#lb-water)" />
        <Towers reflect />
        <Towers />
        {/* low band of trees along the shore */}
        <path d={`M262 ${WATER} q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 V ${WATER} Z`} fill="#4e9454" />
        <path d={`M262 ${WATER} q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 q 7 -13 14 0 q 7 -11 14 0 q 7 -9 14 0 q 7 -14 14 0 q 7 -12 14 0 q 7 -10 14 0 q 7 -8 14 0 V ${WATER} Z`} fill="#6cb86c" opacity="0.6" transform="translate(7 2)" />
        <Palm x={395} h={96} lean={-5} scale={1} />
        <Palm x={365} h={74} lean={4} scale={0.85} />
        <Palm x={565} h={68} lean={-3} scale={0.75} />
        <Palm x={735} h={58} lean={3} scale={0.7} />
        <Dome />
        {/* shimmer lines on the water */}
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={`w${i}`} x={280 + ((i * 137) % 640)} y={WATER + 8 + (i % 5) * 7} width={30 + (i % 4) * 14} height={1.5} fill="#ffffff" opacity="0.6" />
        ))}
      </g>

      {/* purple-and-gold waves */}
      <path d="M0 175 C 120 230, 300 225, 520 236 L520 240 L0 240 Z" fill="url(#lb-wave)" />
      <path d="M0 175 C 120 230, 300 225, 520 236" stroke="url(#lb-gold)" strokeWidth="4" fill="none" />
      <path d="M1000 240 C 1250 235, 1450 215, 1600 170 L1600 240 Z" fill="url(#lb-wave)" />
      <path d="M1000 240 C 1250 235, 1450 215, 1600 170" stroke="url(#lb-gold)" strokeWidth="4" fill="none" />
    </svg>
  );
}

/** Siraj's lantern with golden rays behind it. */
export function RadiantLantern({ className = "" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`} aria-hidden="true">
      <svg className="absolute h-44 w-44 animate-[spin_60s_linear_infinite]" viewBox="-100 -100 200 200">
        {Array.from({ length: 24 }, (_, i) => (
          <rect key={i} x="-1" y="-96" width="2" height={i % 2 ? 18 : 30} rx="1" fill="#f59e0b" opacity="0.35" transform={`rotate(${i * 15})`} />
        ))}
      </svg>
      <span className="absolute h-36 w-36 animate-pulse rounded-full bg-amber-300/50 blur-3xl" />
      <img src="/lantern.png" alt="" className="relative h-40 w-32 object-contain drop-shadow-[0_10px_25px_rgba(234,88,12,0.4)]" />
    </div>
  );
}
