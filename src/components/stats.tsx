/** Statistics in Siraj's look: KPI cards, a progress ring, stacked bars and a readers' board. */
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useId } from "react";

export type Tone = "orange" | "blue" | "green" | "purple";

const TONES: Record<Tone, { chip: string; bar: string; soft: string; from: string; to: string }> = {
  orange: { chip: "from-orange-500 to-amber-400", bar: "from-orange-500 to-amber-400", soft: "bg-orange-50", from: "#f97316", to: "#fbbf24" },
  blue: { chip: "from-blue-600 to-sky-400", bar: "from-blue-600 to-sky-400", soft: "bg-blue-50", from: "#2563eb", to: "#38bdf8" },
  green: { chip: "from-emerald-600 to-teal-400", bar: "from-emerald-600 to-teal-400", soft: "bg-emerald-50", from: "#059669", to: "#2dd4bf" },
  purple: { chip: "from-violet-600 to-fuchsia-400", bar: "from-violet-600 to-fuchsia-400", soft: "bg-violet-50", from: "#7c3aed", to: "#e879f9" },
};

/** A circular gauge, 0–100. */
export function Ring({
  value,
  tone = "purple",
  size = 72,
  stroke = 8,
  children,
}: {
  value: number | null;
  tone?: Tone;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const id = useId().replace(/:/g, "");
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const shown = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={TONES[tone].from} />
            <stop offset="100%" stopColor={TONES[tone].to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#g${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length - (shown / 100) * length}
          style={{ transition: "stroke-dashoffset 900ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** One key figure: a coloured icon chip, the number, and a line of context. */
export function KpiCard({
  icon: Icon,
  tone,
  label,
  value,
  caption,
  ratio,
  ring,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string | number;
  caption?: string;
  /** 0–100: a thin bar under the figure. */
  ratio?: number | null;
  /** 0–100: a ring beside the figure instead of the bar. */
  ring?: number | null;
}) {
  const t = TONES[tone];
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(15,23,42,0.10)]">
      <span className={`absolute -bottom-16 -end-12 h-36 w-36 rounded-full ${t.soft} transition-transform duration-500 group-hover:scale-125`} aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${t.chip} text-white shadow-md`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium text-gray-500">{label}</span>
          </div>
          <p className="text-4xl font-extrabold tracking-tight text-gray-900 tabular-nums">{value}</p>
        </div>
        {ring !== undefined ? (
          <Ring value={ring} tone={tone}>
            <span className="text-sm font-bold text-gray-700">{ring === null ? "—" : `${ring}%`}</span>
          </Ring>
        ) : null}
      </div>
      {ratio !== undefined && ring === undefined ? (
        <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full bg-gradient-to-l ${t.bar} transition-all duration-700`}
            style={{ width: `${Math.max(0, Math.min(100, ratio ?? 0))}%` }}
          />
        </div>
      ) : null}
      {caption ? <p className="relative mt-3 text-xs text-gray-500">{caption}</p> : null}
    </div>
  );
}

/** A white panel with a title, for charts. */
export function Panel({ title, aside, children, className = "" }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ${className}`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export type Segment = { value: number; label: string; className: string };

/** A horizontal bar split into segments (e.g. completed / reading / not started). */
export function StackedBar({ segments }: { segments: Segment[] }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-gray-100">
      {total === 0
        ? null
        : segments.map((segment) =>
            segment.value === 0 ? null : (
              <div
                key={segment.label}
                title={`${segment.label}: ${segment.value}`}
                className={`h-full ${segment.className} transition-all duration-700`}
                style={{ width: `${(segment.value / total) * 100}%` }}
              />
            ),
          )}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; className: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 rounded-full ${item.className}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** The class's most active readers, by pages read. */
export function Leaderboard({
  rows,
  unit,
  empty,
}: {
  rows: { name: string; value: number; note: string }[];
  unit: (n: number) => string;
  empty: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (rows.length === 0) return <p className="py-6 text-center text-sm text-gray-500">{empty}</p>;
  return (
    <ol className="space-y-4">
      {rows.map((row, index) => (
        <li key={row.name} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 font-semibold text-gray-800">
              <span className="w-6 text-center text-base">{MEDALS[index] ?? <span className="text-gray-400">{index + 1}</span>}</span>
              {row.name}
            </span>
            <span className="text-xs text-gray-500">
              {unit(row.value)} · {row.note}
            </span>
          </div>
          <div className="ms-8 h-2 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-gradient-to-l from-orange-500 to-blue-500" style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
