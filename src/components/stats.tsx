/** Statistics in Siraj's look: KPI cards, a progress ring, stacked bars and a readers' board. */
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useId, useState } from "react";

export type Tone = "orange" | "blue" | "green" | "purple";

const TONES: Record<Tone, { chip: string; bar: string; soft: string; card: string; from: string; to: string }> = {
  orange: { chip: "from-orange-500 to-amber-400", bar: "from-orange-500 to-amber-400", soft: "bg-orange-50", card: "border-orange-200 bg-gradient-to-br from-orange-50/90 to-white", from: "#f97316", to: "#fbbf24" },
  blue: { chip: "from-blue-600 to-sky-400", bar: "from-blue-600 to-sky-400", soft: "bg-blue-50", card: "border-blue-200 bg-gradient-to-br from-blue-50/90 to-white", from: "#2563eb", to: "#38bdf8" },
  green: { chip: "from-emerald-600 to-teal-400", bar: "from-emerald-600 to-teal-400", soft: "bg-emerald-50", card: "border-emerald-200 bg-gradient-to-br from-emerald-50/90 to-white", from: "#059669", to: "#2dd4bf" },
  purple: { chip: "from-violet-600 to-fuchsia-400", bar: "from-violet-600 to-fuchsia-400", soft: "bg-violet-50", card: "border-violet-200 bg-gradient-to-br from-violet-50/90 to-white", from: "#7c3aed", to: "#e879f9" },
};

const prefersStill = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** False on the first paint and true right after, so bars, rings and slices grow from zero. */
export function useGrown(): boolean {
  const [grown, setGrown] = useState(prefersStill);
  useEffect(() => {
    if (grown) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setGrown(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [grown]);
  return grown;
}

/** A number that counts up to its value. */
export function CountUp({ value, duration = 900 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(() => (prefersStill() ? value : 0));
  useEffect(() => {
    if (prefersStill()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      setShown(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  const digits = Number.isInteger(value) ? 0 : 1;
  return <>{shown.toLocaleString("en", { minimumFractionDigits: digits, maximumFractionDigits: digits })}</>;
}

/** A KPI figure: numbers and percentages count up; anything else is shown as it is. */
function Figure({ value }: { value: string | number }) {
  if (typeof value === "number") return <CountUp value={value} />;
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(value);
  if (percent) return <><CountUp value={Number(percent[1])} />%</>;
  return <>{value}</>;
}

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
  const grown = useGrown();
  const shown = grown ? Math.max(0, Math.min(100, value ?? 0)) : 0;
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
          style={{ transition: "stroke-dashoffset 1100ms cubic-bezier(0.22, 1, 0.36, 1)" }}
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
  badge,
  tinted = false,
}: {
  tinted?: boolean;
  badge?: ReactNode;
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
    <div
      className={`group relative overflow-hidden rounded-3xl border p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_40px_rgba(15,23,42,0.10)] ${
        tinted ? t.card : "border-gray-100 bg-white"
      }`}
    >
      {tinted ? null : (
        <span className={`absolute -bottom-16 -end-12 h-36 w-36 rounded-full ${t.soft} transition-transform duration-500 group-hover:scale-125`} aria-hidden="true" />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 items-center justify-center ${tinted ? "rounded-full" : "rounded-2xl"} bg-gradient-to-br ${t.chip} text-white shadow-md`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="text-sm font-medium text-gray-500">{label}</span>
          </div>
          <p className="text-4xl font-extrabold tracking-tight text-gray-900 tabular-nums">
            <span dir="ltr" className="inline-block">
              <Figure value={value} />
            </span>
          </p>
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
      {caption || badge ? (
        <div className="relative mt-3 flex items-end justify-between gap-2">
          <p className="text-xs leading-relaxed text-gray-500">{caption}</p>
          {badge ? <span className="flex shrink-0 items-center gap-1.5">{badge}</span> : null}
        </div>
      ) : null}
    </div>
  );
}

/** A white panel with a title, for charts. */
export function Panel({
  title,
  aside,
  children,
  className = "",
  delay,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Milliseconds: the panel rises into place after this delay. */
  delay?: number;
}) {
  return (
    <section
      className={`rounded-3xl border border-gray-100 bg-white p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] ${delay === undefined ? "" : "siraj-rise"} ${className}`}
      style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
    >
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
  const grown = useGrown();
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
                className={`h-full ${segment.className} transition-all duration-1000 ease-out`}
                style={{ width: grown ? `${(segment.value / total) * 100}%` : "0%" }}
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
  const grown = useGrown();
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
            <div
              className="h-full rounded-full bg-gradient-to-l from-orange-500 to-blue-500 transition-[width] duration-1000 ease-out"
              style={{ width: grown ? `${(row.value / max) * 100}%` : "0%", transitionDelay: `${index * 90}ms` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Change badge and source note ---------- */

/** ▲ 12% / ▼ 8% against the previous period; nothing when there is nothing to compare. */
export function Delta({ value, note }: { value: number | null; note: string }) {
  if (value === null) return null;
  const up = value > 0;
  const flat = value === 0;
  return (
    <span
      title={note}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
        flat ? "bg-gray-100 text-gray-500" : up ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
      }`}
    >
      {flat ? "■" : up ? "▲" : "▼"} <span dir="ltr">{Math.abs(value) > 300 ? "300%+" : `${Math.abs(value)}%`}</span>
    </span>
  );
}

/** A small ⓘ that tells where a figure comes from. */
export function Source({ text }: { text: string }) {
  return (
    <span className="group/source relative inline-flex cursor-help items-center text-gray-400" tabIndex={0} aria-label={text}>
      ⓘ
      <span className="pointer-events-none absolute bottom-6 end-0 z-20 hidden w-64 rounded-xl bg-gray-900 px-3 py-2 text-xs leading-relaxed text-white shadow-xl group-hover/source:block group-focus/source:block">
        {text}
      </span>
    </span>
  );
}

/* ---------- Line chart ---------- */

export type LineSeries = { label: string; values: number[]; color: string };

/** Lines over labelled points (days or weeks), drawn right to left as Arabic reads. */
export function LineChart({
  labels,
  series,
  height = 280,
  width = 1100,
  valueLabels = false,
}: {
  valueLabels?: boolean;
  labels: string[];
  series: LineSeries[];
  height?: number;
  width?: number;
}) {
  const pad = { top: valueLabels ? 40 : 16, right: 24, bottom: 34, left: 40 };
  const max = Math.max(1, ...series.flatMap((line) => line.values));
  const nice = Math.ceil(max / 4) * 4 || 4;
  const n = labels.length;
  // Time runs left to right, as in most dashboards (also in Arabic ones).
  const x = (i: number) => pad.left + (n <= 1 ? 0.5 : i / (n - 1)) * (width - pad.left - pad.right);
  const y = (v: number) => pad.top + (1 - v / nice) * (height - pad.top - pad.bottom);
  const every = Math.max(1, Math.ceil(n / 8));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img">
        {[0, 1, 2, 3, 4].map((step) => {
          const value = (nice / 4) * step;
          return (
            <g key={step}>
              <line x1={pad.left} x2={width - pad.right} y1={y(value)} y2={y(value)} stroke="#eef2f7" />
              <text x={pad.left - 8} y={y(value) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">
                {value}
              </text>
            </g>
          );
        })}
        {labels.map((label, i) =>
          i % every === 0 || (i === n - 1 && (n - 1) % every >= every / 2) ? (
            <text key={label} x={x(i)} y={height - 10} textAnchor="middle" fontSize="12" fill="#94a3b8" direction="ltr">
              {label}
            </text>
          ) : null,
        )}
        {series.map((line) => {
          const points = line.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
          const area = `${x(0)},${y(0)} ${points} ${x(n - 1)},${y(0)}`;
          return (
            <g key={line.label}>
              <polygon points={area} fill={line.color} opacity="0.08" />
              <polyline points={points} fill="none" stroke={line.color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              {line.values.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 6 : n <= 31 ? (valueLabels ? 5 : 3) : 0} fill="#fff" stroke={line.color} strokeWidth="2.5" />
              ))}
              {valueLabels
                ? line.values.map((v, i) => (
                    <g key={`v${i}`}>
                      <rect x={x(i) - 18} y={y(v) - 32} width="36" height="20" rx="6" fill="#fff" stroke="#e5e7eb" />
                      <text x={x(i)} y={y(v) - 18} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1f2937">
                        {v}
                      </text>
                    </g>
                  ))
                : null}
            </g>
          );
        })}
        {labels.map((label, i) => (
          <rect
            key={`h${label}`}
            x={x(i) - (width - pad.left - pad.right) / Math.max(1, n - 1) / 2}
            y={pad.top}
            width={(width - pad.left - pad.right) / Math.max(1, n - 1)}
            height={height - pad.top - pad.bottom}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
        {hover !== null ? <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={height - pad.bottom} stroke="#cbd5e1" strokeDasharray="4 4" /> : null}
      </svg>
      {hover !== null ? (
        <div className="pointer-events-none absolute top-2 start-2 rounded-xl bg-gray-900/90 px-3 py-2 text-xs text-white shadow-lg">
          <p className="mb-1 font-semibold">{labels[hover]}</p>
          {series.map((line) => (
            <p key={line.label} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: line.color }} />
              {line.label}: {line.values[hover]}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Heatmap ---------- */

const HEAT = ["bg-gray-100", "bg-orange-100", "bg-orange-200", "bg-orange-400", "bg-orange-600"];

/** Students × days; the deeper the colour, the more pages that day. */
export function Heatmap({
  rows,
  days,
  dayLabel,
  cellTitle,
}: {
  rows: { name: string; values: number[] }[];
  days: string[];
  dayLabel: (day: string) => string;
  cellTitle: (name: string, day: string, value: number) => string;
}) {
  const max = Math.max(1, ...rows.flatMap((row) => row.values));
  const level = (v: number) => (v === 0 ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] table-fixed border-separate" style={{ borderSpacing: 3 }} dir="ltr">
        <thead>
          <tr>
            {days.map((day, i) => (
              <th key={day} className="h-5 overflow-visible whitespace-nowrap text-center align-bottom text-[10px] font-normal text-gray-400">
                {(days.length - 1 - i) % 7 === 0 ? dayLabel(day) : ""}
              </th>
            ))}
            <th className="w-28" />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              {row.values.map((value, i) => (
                <td key={days[i]} title={cellTitle(row.name, days[i]!, value)} className={`h-6 rounded-[5px] ${HEAT[level(value)]}`} />
              ))}
              <th className="truncate ps-3 text-end text-xs font-medium text-gray-600" dir="rtl">
                {row.name}
              </th>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HeatLegend({ less, more }: { less: string; more: string }) {
  return (
    <span className="flex items-center gap-1 text-xs text-gray-500">
      {less}
      {HEAT.map((tone) => (
        <span key={tone} className={`h-3 w-3 rounded-[3px] ${tone}`} />
      ))}
      {more}
    </span>
  );
}

/* ---------- Horizontal bars ---------- */

export function HBars({
  rows,
  onSelect,
}: {
  rows: { key: string; label: string; value: number; note?: string; tone?: string }[];
  onSelect?: (key: string) => void;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.key}>
          <button
            type="button"
            disabled={!onSelect}
            onClick={() => onSelect?.(row.key)}
            className="w-full space-y-1.5 rounded-xl p-1 text-start transition-colors enabled:hover:bg-orange-50/60"
          >
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-gray-800">{row.label}</span>
              <span className="text-xs text-gray-500">
                <span className="font-bold text-gray-800">{row.value}</span>
                {row.note ? ` · ${row.note}` : ""}
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full bg-gradient-to-l ${row.tone ?? "from-orange-500 to-blue-500"} transition-all duration-700`}
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
          </button>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Donut ---------- */

export type DonutSlice = { label: string; value: number; color: string };

/** Parts of a whole (2–5 slices), the total in the middle and the shares beside it. */
export function Donut({
  slices,
  center,
  centerNote,
  size = 168,
}: {
  slices: DonutSlice[];
  center: string | number;
  centerNote: string;
  size?: number;
}) {
  const grown = useGrown();
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const stroke = 26;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
          {total > 0
            ? slices.map((slice) => {
                const part = (slice.value / total) * length;
                const gap = slices.filter((s) => s.value > 0).length > 1 ? 3 : 0;
                const el = (
                  <circle
                    key={slice.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={stroke}
                    strokeDasharray={`${grown ? Math.max(0, part - gap) : 0} ${length}`}
                    strokeDashoffset={-offset}
                    style={{ transition: "stroke-dasharray 1100ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                  />
                );
                offset += part;
                return slice.value > 0 ? el : null;
              })
            : null}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-gray-900">{center}</span>
          <span className="text-xs text-gray-500">{centerNote}</span>
        </div>
      </div>
      <ul className="min-w-[150px] space-y-3">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2 font-medium text-gray-700">
              <span className="h-3 w-3 rounded-full" style={{ background: slice.color }} />
              {slice.label}
            </span>
            <span className="text-gray-500">
              <span className="font-bold text-gray-900">{total === 0 ? 0 : Math.round((slice.value / total) * 100)}%</span> ({slice.value})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Column chart ---------- */

/** A round step for the value axis: 1, 2, 2.5 or 5 × a power of ten, so four steps reach past the top value. */
function niceStep(max: number): number {
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * power >= raw) return Math.max(1, Math.ceil(m * power));
  return Math.ceil(power * 10);
}

/** One measure over labelled periods: columns that grow in one after another, a dashed average line,
 *  the highest value labelled, and a tooltip on hover or focus. */
export function ColumnChart({
  labels,
  values,
  label,
  from,
  to,
  averageLabel,
  height = 280,
  width = 1100,
  rightToLeft = false,
}: {
  /** Draw the first label on the right (for lists such as weekdays, not for time). */
  rightToLeft?: boolean;
  labels: readonly string[];
  values: number[];
  /** What the values are (shown in the tooltip). */
  label: string;
  /** Gradient of the columns, top to bottom. */
  from: string;
  to: string;
  averageLabel: string;
  height?: number;
  width?: number;
}) {
  const id = useId().replace(/:/g, "");
  const grown = useGrown();
  const [hover, setHover] = useState<number | null>(null);
  // The right gutter holds the average's label, clear of the columns.
  const pad = { top: 34, right: 104, bottom: 34, left: 40 };
  const n = values.length;
  const top = Math.max(0, ...values);
  const step = niceStep(Math.max(1, top));
  const nice = step * 4;
  const slot = (width - pad.left - pad.right) / Math.max(1, n);
  const barW = Math.max(4, Math.min(46, slot * 0.62));
  const x = (i: number) => pad.left + slot * (rightToLeft ? n - 1 - i : i) + slot / 2;
  const y = (v: number) => pad.top + (1 - v / nice) * (height - pad.top - pad.bottom);
  const base = y(0);
  const average = n === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / n;
  const peak = top > 0 ? values.indexOf(top) : -1;
  const every = Math.max(1, Math.ceil(n / 10));
  const column = (i: number, v: number) => {
    const h = base - y(v);
    if (h <= 0) return "";
    const r = Math.min(4, h, barW / 2);
    const x0 = x(i) - barW / 2;
    const t = base - h;
    return `M${x0},${base} V${t + r} Q${x0},${t} ${x0 + r},${t} H${x0 + barW - r} Q${x0 + barW},${t} ${x0 + barW},${t + r} V${base} Z`;
  };
  const fmt = (v: number) => v.toLocaleString("en", { maximumFractionDigits: 1 });
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`c${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={from} />
            <stop offset="100%" stopColor={to} />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={pad.left} x2={width - pad.right} y1={y(step * k)} y2={y(step * k)} stroke={k === 0 ? "#e2e8f0" : "#f1f5f9"} />
            <text x={pad.left - 8} y={y(step * k) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">
              {step * k}
            </text>
          </g>
        ))}
        {labels.map((text, i) =>
          i % every === 0 || i === n - 1 ? (
            <text key={`l${i}`} x={x(i)} y={height - 10} textAnchor="middle" fontSize="12" fill={hover === i ? "#334155" : "#94a3b8"} direction="ltr">
              {text}
            </text>
          ) : null,
        )}
        {values.map((v, i) =>
          v > 0 ? (
            <path
              key={`b${i}`}
              d={column(i, v)}
              fill={`url(#c${id})`}
              opacity={hover === null || hover === i ? 1 : 0.4}
              style={{
                transformBox: "fill-box",
                transformOrigin: "center bottom",
                transform: grown ? "scaleY(1)" : "scaleY(0)",
                transition: `transform 800ms cubic-bezier(0.22, 1, 0.36, 1) ${Math.min(i * 22, 600)}ms, opacity 200ms`,
              }}
            />
          ) : (
            <line key={`b${i}`} x1={x(i) - barW / 2} x2={x(i) + barW / 2} y1={base - 1} y2={base - 1} stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />
          ),
        )}
        {average > 0 ? (
          <g style={{ opacity: grown ? 1 : 0, transition: "opacity 600ms ease 700ms" }}>
            <line x1={pad.left} x2={width - pad.right} y1={y(average)} y2={y(average)} stroke="#64748b" strokeDasharray="6 6" strokeWidth="1.5" />
            <rect x={width - pad.right + 8} y={y(average) - 10} width="92" height="20" rx="10" fill="#fff" stroke="#cbd5e1" />
            <text x={width - pad.right + 54} y={y(average) + 4} textAnchor="middle" fontSize="12" fill="#475569">
              {averageLabel} {fmt(average)}
            </text>
          </g>
        ) : null}
        {peak >= 0 ? (
          <g style={{ opacity: grown ? 1 : 0, transition: "opacity 500ms ease 900ms" }}>
            <rect x={x(peak) - 20} y={y(top) - 26} width="40" height="20" rx="10" fill="#1f2937" />
            <text x={x(peak)} y={y(top) - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">
              {fmt(top)}
            </text>
          </g>
        ) : null}
        {values.map((_, i) => (
          <rect
            key={`h${i}`}
            x={x(i) - slot / 2}
            y={pad.top}
            width={slot}
            height={height - pad.top - pad.bottom}
            fill="transparent"
            tabIndex={0}
            aria-label={`${labels[i]}: ${values[i]}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="outline-none"
          />
        ))}
      </svg>
      {hover !== null ? (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl bg-gray-900/90 px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${(x(hover) / width) * 100}%` }}
        >
          <p className="mb-0.5 font-semibold" dir="ltr">
            {labels[hover]}
          </p>
          <p className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full" style={{ background: from }} />
            {label}: <span className="font-bold">{values[hover]}</span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
