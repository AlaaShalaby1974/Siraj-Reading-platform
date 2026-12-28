/**
 * A raised, three-dimensional-looking badge drawn in SVG: a gold-rimmed shield with a purple face, a
 * shine, laurel branches and a gold emblem. A badge not yet earned is drawn in grey with a lock.
 */
import { useId } from "react";
import type { ReactNode } from "react";

export type BadgeEmblem = "book" | "flame" | "trophy" | "compass" | "speech" | "books";

const SHIELD = "M60 6 L104 22 Q106 70 60 112 Q14 70 16 22 Z";
const FACE = "M60 16 L95 29 Q96 67 60 101 Q24 67 25 29 Z";

function Emblem({ kind, fill }: { kind: BadgeEmblem; fill: string }): ReactNode {
  switch (kind) {
    case "book":
      return (
        <g fill={fill}>
          <path d="M40 46 Q50 42 59 47 L59 76 Q50 71 40 75 Z" />
          <path d="M80 46 Q70 42 61 47 L61 76 Q70 71 80 75 Z" />
          <path d="M44 52 h11 M44 58 h11 M44 64 h11 M65 52 h11 M65 58 h11 M65 64 h11" stroke="#4c1d95" strokeWidth="1.6" opacity="0.55" />
        </g>
      );
    case "flame":
      return (
        <path
          fill={fill}
          d="M60 36 C66 46 76 52 74 66 C73 76 66 82 60 82 C52 82 45 76 45 67 C45 58 51 54 53 47 C56 52 57 56 56 60 C61 56 63 47 60 36 Z"
        />
      );
    case "trophy":
      return (
        <g fill={fill}>
          <path d="M46 40 h28 v10 q0 16 -14 18 q-14 -2 -14 -18 Z" />
          <path d="M46 44 q-9 0 -8 8 q1 8 10 9" fill="none" stroke={fill} strokeWidth="3.5" />
          <path d="M74 44 q9 0 8 8 q-1 8 -10 9" fill="none" stroke={fill} strokeWidth="3.5" />
          <rect x="56" y="67" width="8" height="8" />
          <rect x="48" y="75" width="24" height="6" rx="2" />
        </g>
      );
    case "compass":
      return (
        <g>
          <circle cx="60" cy="59" r="20" fill="none" stroke={fill} strokeWidth="4" />
          <path d="M60 43 L66 59 L60 75 L54 59 Z" fill={fill} />
          <circle cx="60" cy="59" r="3" fill="#4c1d95" />
        </g>
      );
    case "speech":
      return (
        <g fill={fill}>
          <path d="M40 42 h40 q4 0 4 4 v22 q0 4 -4 4 h-22 l-10 9 v-9 h-8 q-4 0 -4 -4 v-22 q0 -4 4 -4 Z" />
          <path d="M48 52 h24 M48 60 h16" stroke="#4c1d95" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </g>
      );
    case "books":
      return (
        <g fill={fill}>
          <rect x="42" y="42" width="9" height="36" rx="1.5" />
          <rect x="53" y="38" width="9" height="40" rx="1.5" />
          <rect x="65" y="44" width="9" height="34" rx="1.5" transform="rotate(12 69 61)" />
        </g>
      );
  }
}

function Laurel({ side, fill }: { side: 1 | -1; fill: string }) {
  const leaves = [0, 1, 2, 3, 4].map((i) => {
    const y = 96 - i * 13;
    const x = 60 + side * (40 + Math.sin(i / 1.6) * 6);
    return <ellipse key={i} cx={x} cy={y} rx="4" ry="8" transform={`rotate(${side * (35 + i * 8)} ${x} ${y})`} fill={fill} />;
  });
  return <g>{leaves}</g>;
}

export function BadgeArt({ emblem, earned, size = 96 }: { emblem: BadgeEmblem; earned: boolean; size?: number }) {
  const id = useId().replace(/:/g, "");
  const gold = earned ? `url(#${id}-gold)` : `url(#${id}-silver)`;
  const face = earned ? `url(#${id}-face)` : `url(#${id}-grey)`;
  return (
    <svg viewBox="0 0 120 126" width={size} height={size * 1.05} aria-hidden="true" className={earned ? "drop-shadow-[0_8px_10px_rgba(76,29,149,0.35)]" : "opacity-80"}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.35" stopColor="#f5c542" />
          <stop offset="0.7" stopColor="#c98a12" />
          <stop offset="1" stopColor="#8a5a07" />
        </linearGradient>
        <linearGradient id={`${id}-silver`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3f4f6" />
          <stop offset="1" stopColor="#9ca3af" />
        </linearGradient>
        <radialGradient id={`${id}-face`} cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset="0.55" stopColor="#5b21b6" />
          <stop offset="1" stopColor="#2e1065" />
        </radialGradient>
        <radialGradient id={`${id}-grey`} cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#e5e7eb" />
          <stop offset="1" stopColor="#c4c8cf" />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <Laurel side={1} fill={gold} />
      <Laurel side={-1} fill={gold} />
      {/* rim, with a darker underside for depth */}
      <path d={SHIELD} transform="translate(0 3)" fill={earned ? "#5b3a06" : "#9ca3af"} opacity="0.6" />
      <path d={SHIELD} fill={gold} />
      <path d={SHIELD} fill="none" stroke="#ffffff" strokeOpacity={earned ? 0.55 : 0.4} strokeWidth="1.2" />
      <path d={FACE} fill={face} stroke={earned ? "#3b0764" : "#9ca3af"} strokeWidth="1.5" />
      <path d="M60 16 L95 29 Q95.5 45 88 56 Q60 44 26 52 Q24.5 40 25 29 Z" fill={`url(#${id}-shine)`} />
      <g transform="translate(0 2)" opacity="0.45">
        <Emblem kind={emblem} fill={earned ? "#1e0b3a" : "#6b7280"} />
      </g>
      <Emblem kind={emblem} fill={gold} />
      {earned ? (
        <g fill="#fde68a">
          <circle cx="60" cy="92" r="2.2" />
          <circle cx="51" cy="89" r="1.4" />
          <circle cx="69" cy="89" r="1.4" />
        </g>
      ) : (
        <g transform="translate(60 92)">
          <rect x="-7" y="-4" width="14" height="11" rx="2" fill="#6b7280" />
          <path d="M-4.5 -4 v-3 a4.5 4.5 0 0 1 9 0 v3" fill="none" stroke="#6b7280" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}
