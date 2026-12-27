/** An original Emirati skyline for page headers: towers, palms, a lattice dome and the flag. */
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
      {/* lattice dome */}
      <g transform="translate(470 0)">
        <path d="M0 128 Q90 72 180 128 Z" fill="#e2e8f0" />
        <path d="M0 128 Q90 72 180 128" fill="none" stroke="#94a3b8" strokeWidth="2" />
        {[20, 45, 70, 90, 110, 135, 160].map((x) => (
          <line key={x} x1={x} y1="128" x2="90" y2="94" stroke="#cbd5e1" strokeWidth="1" />
        ))}
        <path d="M30 116 Q90 88 150 116" fill="none" stroke="#cbd5e1" strokeWidth="1" />
        <rect x="40" y="122" width="100" height="6" fill="#cbd5e1" />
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
      {/* flag */}
      <g transform="translate(372 30)">
        <line x1="0" y1="0" x2="0" y2="98" stroke="#64748b" strokeWidth="2" />
        <rect x="1" y="2" width="9" height="24" fill="#dc2626" />
        <rect x="10" y="2" width="30" height="8" fill="#16a34a" />
        <rect x="10" y="10" width="30" height="8" fill="#ffffff" stroke="#e5e7eb" strokeWidth="0.5" />
        <rect x="10" y="18" width="30" height="8" fill="#111827" />
      </g>
      <rect y="128" width="760" height="22" fill="url(#water)" />
    </svg>
  );
}
