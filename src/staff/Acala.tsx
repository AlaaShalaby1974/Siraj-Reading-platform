/**
 * The ACALA tab: the class's cognitive profile in the five reading domains, from the teacher's reviews
 * of comprehension answers only (Claude's proposals never count). With no reviews, it explains how the
 * profile fills; no number is shown that the teacher has not judged.
 */
import { BrainCircuit, Users } from "lucide-react";
import { LevelBadge } from "@/components/Level";
import { Panel, Source, useGrown } from "@/components/stats";
import { useMessages } from "@/lib/messages";
import { DOMAINS, byDomain, domainLevelCounts, studentDomainMeans, supportGroups } from "@/lib/performance";
import type { Domain } from "@/lib/performance";
import type { ReportContext } from "./Reports";

const LEVEL_COLORS: Record<1 | 2 | 3 | 4, string> = { 4: "#7c3aed", 3: "#22c55e", 2: "#f59e0b", 1: "#ef4444" };
/** The class goal: this share of answers at "meets" or above. */
const TARGET = 80;
/** Below "meets" in this many domains or more: one broad-support card instead of a card per domain. */
const BROAD = 3;

const cellTone = (mean: number | null) =>
  mean === null
    ? "bg-gray-50 text-gray-300"
    : mean >= 3.5
      ? "bg-violet-100 text-violet-800"
      : mean >= 2.5
        ? "bg-green-100 text-green-800"
        : mean >= 1.5
          ? "bg-amber-100 text-amber-800"
          : "bg-red-100 text-red-700";

export function AcalaTab({ ctx }: { ctx: ReportContext }) {
  const all = useMessages();
  const m = all.staff.reports.acala;
  const d = all.dash;
  const lv = all.siraj.questions.level;
  const ids = ctx.roster.students.map((student) => student.id);
  const nameOf = (id: string) => ctx.roster.students.find((student) => student.id === id)?.displayName ?? "—";

  if (ctx.reviews.length === 0) {
    return (
      <div className="overflow-hidden rounded-3xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-blue-50 p-8 shadow-[0_8px_30px_rgba(15,23,42,0.06)]">
        <div className="flex flex-wrap items-start gap-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-400 text-white shadow-lg">
            <BrainCircuit className="h-8 w-8" />
          </span>
          <div className="max-w-3xl flex-1 space-y-3">
            <h3 className="text-2xl font-bold text-gray-900">{m.emptyTitle}</h3>
            <p className="leading-relaxed text-gray-700">{m.body}</p>
            <p className="rounded-2xl bg-white/70 px-4 py-3 text-sm text-violet-800">{m.needs}</p>
          </div>
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {m.steps.map((step, index) => (
            <li key={step} className="rounded-2xl border border-violet-100 bg-white p-5">
              <span className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">
                {index + 1}
              </span>
              <p className="text-sm font-medium text-gray-700">{step}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const grown = useGrown();
  const domains = byDomain(ctx.reviews);
  const counts = domainLevelCounts(ctx.reviews);
  const means = studentDomainMeans(ctx.reviews, ids).filter((row) => row.count > 0);
  // A student below "meets" in BROAD or more domains gets one card of their own instead of one per domain.
  const allGroups = supportGroups(means);
  const weakIn = new Map<string, number>();
  for (const group of allGroups) for (const id of group.studentIds) weakIn.set(id, (weakIn.get(id) ?? 0) + 1);
  const broad = [...weakIn.entries()].filter(([, n]) => n >= BROAD).sort((a, b) => b[1] - a[1]);
  const broadIds = new Set(broad.map(([id]) => id));
  const groups = allGroups
    .map((group) => ({ ...group, studentIds: group.studentIds.filter((id) => !broadIds.has(id)) }))
    .filter((group) => group.studentIds.length > 0);
  const scored = counts
    .filter((row) => row.total > 0)
    .map((row) => ({ domain: row.domain, meets: Math.round(((row.levels[4] + row.levels[3]) / row.total) * 100) }));
  const reached = scored.filter((row) => row.meets >= TARGET);
  const closest = scored.length ? scored.reduce((a, b) => (b.meets > a.meets ? b : a)) : null;
  const judged = domains.filter((row) => row.percent !== null);
  const strongest = judged.length ? judged.reduce((a, b) => ((b.percent ?? 0) > (a.percent ?? 0) ? b : a)) : null;
  const weakest = judged.length ? judged.reduce((a, b) => ((b.percent ?? 100) < (a.percent ?? 100) ? b : a)) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Panel delay={0} title={m.profile} aside={<Source text={m.source} />}>
          <div className="flex flex-col items-center gap-5">
            <Radar values={domains.map((row) => ({ label: d.domainNames[row.domain], value: row.percent }))} />
            <ul className="grid w-full gap-3 text-sm sm:grid-cols-2">
              {strongest && weakest && strongest.domain !== weakest.domain ? (
                <>
                  <li className="rounded-2xl bg-green-50 px-4 py-3 text-green-900">{m.strongest(d.domainNames[strongest.domain], strongest.percent ?? 0)}</li>
                  <li className="rounded-2xl bg-amber-50 px-4 py-3 text-amber-900">{m.weakest(d.domainNames[weakest.domain], weakest.percent ?? 0)}</li>
                </>
              ) : null}
              <li className="rounded-2xl bg-violet-50 px-4 py-3 text-violet-900">{m.basis(ctx.reviews.length, means.length)}</li>
              {domains.some((row) => row.percent === null) ? (
                <li className="rounded-2xl bg-gray-50 px-4 py-3 text-gray-600">
                  {m.missing(domains.filter((row) => row.percent === null).map((row) => d.domainNames[row.domain]).join("، "))}
                </li>
              ) : null}
            </ul>
          </div>
        </Panel>

        <Panel delay={120} title={m.levelsByDomain}>
          {/* Five rings: each domain's levels, with the share at "meets" or above in the middle. */}
          <ul className="mb-6 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {counts.map((row, index) => (
              <li key={row.domain} className="flex flex-col items-center gap-1.5 text-center">
                <LevelRing levels={row.levels} total={row.total} grown={grown} delay={index * 110} />
                <span className="text-xs font-semibold leading-tight text-gray-600">{d.domainNames[row.domain]}</span>
              </li>
            ))}
          </ul>
          {/* Diverging bars: "meets" and "exceeds" to the right of the centre line, "approaching" and "below" to the left. */}
          <ul className="space-y-3">
            {counts.map((row, index) => {
              const share = (level: 1 | 2 | 3 | 4) => (row.total === 0 ? 0 : (row.levels[level] / row.total) * 100);
              const meets = row.total === 0 ? null : Math.round(share(4) + share(3));
              const half = (levels: readonly (1 | 2 | 3 | 4)[], origin: "left" | "right", justify: string, outer: string) => (
                <div
                  className={`flex flex-1 ${justify} transition-transform duration-1000 ease-out`}
                  style={{ transformOrigin: origin, transform: grown ? "scaleX(1)" : "scaleX(0)", transitionDelay: `${index * 90}ms` }}
                >
                  {levels.map((level) =>
                    row.levels[level] === 0 ? null : (
                      <div
                        key={level}
                        title={`${lv[level]}: ${row.levels[level]}`}
                        className={`h-full ${outer}`}
                        style={{ width: `${share(level)}%`, background: LEVEL_COLORS[level] }}
                      />
                    ),
                  )}
                </div>
              );
              return (
                <li key={row.domain} className="grid grid-cols-[5.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-sm sm:grid-cols-[7.5rem_minmax(0,1fr)_2.75rem] sm:gap-3">
                  <span className="font-semibold leading-tight text-gray-700" title={`${d.domainNames[row.domain]} · ${m.answers(row.total)}`}>
                    {d.domainNames[row.domain]}
                  </span>
                  <div className="relative flex h-4">
                    {half([4, 3], "left", "justify-end gap-0.5", "first:rounded-s-md")}
                    <span className="w-0.5 shrink-0" aria-hidden="true" />
                    <span className="absolute -inset-y-1.5 start-1/2 z-10 w-0.5 -translate-x-1/2 rounded-full bg-gray-700" aria-hidden="true" />
                    {half([2, 1], "right", "justify-start gap-0.5", "last:rounded-e-md")}
                    <span className="absolute -inset-y-1 border-e-2 border-dashed border-gray-500" style={{ insetInlineStart: `${50 - TARGET / 2}%` }} aria-hidden="true" />
                  </div>
                  <span className="text-start font-bold tabular-nums text-gray-800">{meets === null ? "—" : `${meets}%`}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-1 grid grid-cols-[5.5rem_minmax(0,1fr)_2.5rem] gap-2 whitespace-nowrap text-[11px] text-gray-500 sm:grid-cols-[7.5rem_minmax(0,1fr)_2.75rem] sm:gap-3">
            <span />
            <span className="flex justify-between">
              <span>{m.meetsSide}</span>
              <span>{m.belowSide}</span>
            </span>
            <span />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-gray-600">
            {([4, 3, 2, 1] as const).map((level) => (
              <span key={level} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: LEVEL_COLORS[level] }} />
                {lv[level]}
              </span>
            ))}
            <span className="ms-auto text-gray-500">{m.target(TARGET)}</span>
          </div>
          {closest ? (
            <p
              className={`mt-5 rounded-2xl px-4 py-3 text-sm ${
                reached.length === 0 ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-900"
              }`}
            >
              {closest.meets === 0
                ? m.targetZero
                : reached.length === 0
                ? m.targetNone(d.domainNames[closest.domain], closest.meets)
                : reached.length === scored.length
                  ? m.targetAll
                  : m.targetSome(reached.map((row) => d.domainNames[row.domain]).join("، "))}
            </p>
          ) : null}
        </Panel>
      </div>

      <Panel delay={240} title={m.groups} aside={<Users className="h-5 w-5 text-violet-500" />}>
        {groups.length === 0 && broad.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-500">{m.groupsNone}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {broad.length > 0 ? (
              <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 md:col-span-2 xl:col-span-3">
                <div>
                  <p className="font-bold text-rose-900">{m.broadTitle}</p>
                  <p className="text-xs text-gray-600">{m.broadNote(BROAD)}</p>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {broad.map(([id, n]) => (
                    <li key={id} className="rounded-full border border-rose-200 bg-white px-3 py-1 text-sm text-gray-800">
                      {nameOf(id)} <span className="text-xs text-rose-700">· {m.broadCount(n)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-rose-800">{m.broadAction}</p>
              </div>
            ) : null}
            {groups.map((group) => (
              <div key={group.domain} className="space-y-2 rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                <p className="font-bold text-amber-900">{d.domainNames[group.domain]}</p>
                <p className="text-xs text-gray-600">{m.groupNote(group.studentIds.length)}</p>
                <p className="text-sm leading-relaxed text-gray-800">{group.studentIds.map(nameOf).join("، ")}</p>
                <p className="text-xs text-amber-800">{m.groupAction[group.domain]}</p>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel delay={360} title={m.matrix}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-xs text-gray-500">
              <tr>
                <th className="py-2 text-start font-semibold">{d.supportHead.student}</th>
                {DOMAINS.map((domain: Domain) => (
                  <th key={domain} className="px-2 py-2 text-center font-semibold">
                    {d.domainNames[domain]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {means
                .sort((a, b) => nameOf(a.studentId).localeCompare(nameOf(b.studentId), "ar"))
                .map((row) => (
                  <tr key={row.studentId}>
                    <td className="py-2 font-semibold text-gray-800">{nameOf(row.studentId)}</td>
                    {DOMAINS.map((domain) => {
                      const mean = row.means[domain];
                      return (
                        <td key={domain} className="px-2 py-2 text-center">
                          {mean === null ? (
                            <span className={`inline-block rounded-lg px-3 py-1 ${cellTone(null)}`}>—</span>
                          ) : (
                            <LevelBadge level={Math.min(4, Math.max(1, Math.round(mean))) as 1 | 2 | 3 | 4} />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-gray-500">{m.matrixNote}</p>
      </Panel>
    </div>
  );
}

/** A five-axis radar of percentages (0–100); a missing value sits at the centre and is drawn dashed. */
function Radar({ values }: { values: { label: string; value: number | null }[] }) {
  const size = 420;
  const c = size / 2;
  const r = 132;
  const n = values.length;
  const point = (i: number, k: number) => {
    const angle = -Math.PI / 2 - (i * 2 * Math.PI) / n;
    return [c + Math.cos(angle) * r * k, c + Math.sin(angle) * r * k] as const;
  };
  const ring = (k: number) => values.map((_, i) => point(i, k).join(",")).join(" ");
  const shape = values.map((v, i) => point(i, (v.value ?? 0) / 100).join(",")).join(" ");
  const grown = useGrown();
  // The class's shape grows out of the centre when the page opens.
  const grow = {
    transformOrigin: `${c}px ${c}px`,
    transform: grown ? "scale(1)" : "scale(0)",
    transition: "transform 1100ms cubic-bezier(0.34, 1.56, 0.64, 1) 200ms",
  };
  return (
    <svg viewBox={`-60 -8 ${size + 120} ${size + 16}`} className="h-auto w-full max-w-[30rem] shrink-0" role="img" aria-label={values.map((v) => `${v.label} ${v.value ?? "—"}%`).join("، ")}>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} points={ring(k)} fill="none" stroke="#e5e7eb" strokeWidth={1} />
      ))}
      {values.map((_, i) => {
        const [x, y] = point(i, 1);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="#e5e7eb" />;
      })}
      <g style={grow}>
        <polygon points={shape} fill="rgba(124,58,237,0.22)" stroke="#7c3aed" strokeWidth={3.5} strokeLinejoin="round" />
        {values.map((v, i) => {
          const [x, y] = point(i, (v.value ?? 0) / 100);
          return <circle key={i} cx={x} cy={y} r={6} fill={v.value === null ? "#d1d5db" : "#7c3aed"} stroke="#fff" strokeWidth={2} />;
        })}
      </g>
      {values.map((v, i) => {
        const [x, y] = point(i, 1.3);
        return (
          <text key={i} x={x} y={y} textAnchor="middle" className="fill-gray-700" style={{ fontSize: 14, fontWeight: 700 }}>
            <tspan x={x} dy={0}>
              {v.label.length > 14 ? v.label.split(" ").slice(0, 2).join(" ") : v.label}
            </tspan>
            {v.label.length > 14 ? (
              <tspan x={x} dy={16}>
                {v.label.split(" ").slice(2).join(" ")}
              </tspan>
            ) : null}
            <tspan x={x} dy={18} className="fill-violet-700" style={{ fontSize: 15 }}>
              {v.value === null ? "—" : `${v.value}%`}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

/** One domain's answers as a ring of the four levels, the share at "meets" or above in the middle. */
function LevelRing({ levels, total, grown, delay }: { levels: Record<1 | 2 | 3 | 4, number>; total: number; grown: boolean; delay: number }) {
  const size = 84;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const meets = total === 0 ? null : Math.round(((levels[4] + levels[3]) / total) * 100);
  const used = ([4, 3, 2, 1] as const).filter((level) => levels[level] > 0);
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        {total === 0
          ? null
          : used.map((level) => {
              const part = (levels[level] / total) * length;
              const gap = used.length > 1 ? 2.5 : 0;
              const arc = (
                <circle
                  key={level}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={LEVEL_COLORS[level]}
                  strokeWidth={stroke}
                  strokeDasharray={`${grown ? Math.max(0, part - gap) : 0} ${length}`}
                  strokeDashoffset={-offset}
                  style={{ transition: `stroke-dasharray 1100ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms` }}
                />
              );
              offset += part;
              return arc;
            })}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-base font-extrabold tabular-nums text-gray-900">
        {meets === null ? "—" : `${meets}%`}
      </span>
    </div>
  );
}
