/**
 * The report centre of a class: overview, students, reading analysis, and the place kept for ACALA's
 * diagnostics. Everything is computed from real records (reading events, progress, accounts); with none,
 * the panels say so. Reading activity is never shown as a performance level.
 */
import { AlertTriangle, BookOpen, BrainCircuit, CalendarDays, CheckCircle2, FileText, Gauge, Lightbulb, ListChecks, Target, ThumbsUp, User, Users } from "lucide-react";
import { useState } from "react";
import type { ReadingEvent } from "@/lib/analytics";
import {
  activeStudents,
  addDays,
  byShelf,
  byStudent,
  change,
  daysBetween,
  heatmap,
  inRange,
  pagesOf,
  regularity,
  series,
  studentDays,
  topTexts,
} from "@/lib/analytics";
import type { ReactNode } from "react";
import type { ClassRoster, SirajAssignment, SirajProgress, SirajText } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import type { ClassStats } from "@/lib/siraj";
import { percentRead, progressOf, readingStatus } from "@/lib/siraj";
import {
  Delta,
  HBars,
  HeatLegend,
  Heatmap,
  KpiCard,
  Leaderboard,
  Legend,
  LineChart,
  Panel,
  Source,
  StackedBar,
  Donut,
  ColumnChart,
} from "@/components/stats";
import { Modal, Pill } from "@/components/ui";
import type { Insight } from "@/lib/insights";
import { followUps, insights, toneOf } from "@/lib/insights";
import { todayInDubai } from "@/lib/siraj";
import type { ClassReview } from "@/lib/performance";
import { byDomain, levelCounts, meetsPercent, studentLevels, weeklyTrend } from "@/lib/performance";
import { LevelBadge } from "@/components/Level";

export type ReportContext = {
  roster: ClassRoster;
  accounts: { studentId: string; mustChangePassword: boolean; disabledAt: string | null }[];
  assignments: SirajAssignment[];
  free: { text: SirajText; progress: SirajProgress }[];
  events: ReadingEvent[];
  stats: ClassStats;
  range: { from: string; to: string; prevFrom: string | null; prevTo: string | null };
  library: SirajText[];
  /** The teacher's reviews of the class's comprehension answers. */
  reviews: ClassReview[];
};

/** "2026-12-27" → "27/12" (day first, as dates are written in the UAE). */
const shortDay = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;

const nameIn = (roster: ClassRoster) => (id: string) =>
  roster.students.find((student) => student.id === id)?.displayName ?? "";

/* ---------- Analytics (dashboard) ---------- */

export function AnalyticsView({ ctx }: { ctx: ReportContext }) {
  const all = useMessages();
  const m = all.staff.reports;
  const sh = all.shell;
  const d = all.staff.dashboard;
  const ids = ctx.roster.students.map((student) => student.id);
  const today = todayInDubai();
  const now = inRange(ctx.events, ctx.range.from, ctx.range.to);
  const before = ctx.range.prevFrom ? inRange(ctx.events, ctx.range.prevFrom, ctx.range.prevTo) : null;
  const pages = pagesOf(now);
  const days = studentDays(now);
  const perDay = days === 0 ? 0 : pages / days;
  const growth = change(pages, before ? pagesOf(before) : null);
  const list = insights({ studentIds: ids, accounts: ctx.accounts, assignments: ctx.assignments, events: ctx.events, range: ctx.range, today });
  const follow = followUps({ studentIds: ids, accounts: ctx.accounts, assignments: ctx.assignments, events: ctx.events, today });
  const nameOf = nameIn(ctx.roster);
  const openAccounts = ctx.accounts.filter((row) => row.disabledAt === null).length;
  const p = all.dash;
  const perf = meetsPercent(ctx.reviews);
  const domains = byDomain(ctx.reviews);
  const trend = weeklyTrend(ctx.reviews, ctx.range.from, ctx.range.to);
  const levels = studentLevels(ctx.reviews, ids);
  const counts = levelCounts(levels);
  const lv = all.siraj.questions.level;
  const support = levels.filter((row) => row.level !== null && row.level <= 2).sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
  const domainBars = ["from-emerald-500 to-emerald-400", "from-blue-600 to-sky-400", "from-orange-500 to-amber-400", "from-violet-600 to-fuchsia-400", "from-teal-500 to-cyan-400"];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi tinted icon={Users} tone="purple" label={sh.kpi.total} value={ids.length} caption={sh.kpi.totalNote(openAccounts)} source={m.kpi.activeSource} />
        <KpiCard
          tinted
          icon={Gauge}
          tone="blue"
          label={p.perf}
          value={perf === null ? "—" : `${perf}%`}
          ratio={perf ?? 0}
          caption={perf === null ? p.perfNone : p.perfNote(ctx.reviews.length)}
          badge={<Source text={p.perfSource} />}
        />
        <Kpi
          tinted
          icon={BookOpen}
          tone="orange"
          label={sh.kpi.perDay}
          value={perDay.toFixed(1)}
          caption={`${sh.kpi.perDayNote} · ${m.pagesUnit(pages)}`}
          source={m.kpi.pagesSource}
        />
        <Kpi
          tinted
          icon={CheckCircle2}
          tone="green"
          label={m.kpi.completion}
          value={ctx.stats.completion === null ? "—" : `${ctx.stats.completion}%`}
          caption={ctx.stats.pairs === 0 ? d.noAssignments : `(${ctx.stats.done} من ${ctx.stats.pairs})`}
          source={m.kpi.completionSource}
        />
        <Kpi
          tinted
          icon={Target}
          tone="purple"
          label={sh.kpi.growth}
          value={growth === null ? "—" : `${growth > 0 ? "+" : ""}${Math.max(-100, Math.min(300, growth))}%`}
          caption={growth === null ? sh.kpi.growthNone : m.vsPrevious}
          source={m.kpi.pagesSource}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title={p.domains} aside={<Source text={p.domainsNote} />}>
          {ctx.reviews.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">{p.noReviews}</p>
          ) : (
            <ul className="space-y-4">
              {domains.map((row, index) => (
                <li key={row.domain} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3">
                  <span className="text-sm font-semibold leading-tight text-gray-700">{p.domainNames[row.domain]}</span>
                  <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full bg-gradient-to-l ${domainBars[index % domainBars.length]}`}
                      style={{ width: `${row.percent ?? 0}%`, transition: "width 700ms ease" }}
                    />
                  </div>
                  <span className="w-10 text-end text-sm font-bold text-gray-800">{row.percent === null ? "—" : `${row.percent}%`}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={p.trend} aside={<Legend items={[{ label: p.trendNote, className: "bg-violet-600" }]} />}>
          {trend.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">{p.noReviews}</p>
          ) : (
            <LineChart
              height={300}
              width={440}
              valueLabels
              labels={trend.map((point) => shortDay(point.from))}
              series={[{ label: p.trendNote, values: trend.map((point) => point.percent), color: "#7c3aed" }]}
            />
          )}
        </Panel>
        <Panel title={p.levels}>
          {ctx.reviews.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">{p.noReviews}</p>
          ) : (
            <Donut
              center={ids.length - counts.none}
              centerNote={sh.studentsWord}
              slices={[
                { label: lv[4], value: counts[4], color: "#7c3aed" },
                { label: lv[3], value: counts[3], color: "#22c55e" },
                { label: lv[2], value: counts[2], color: "#3b82f6" },
                { label: lv[1], value: counts[1], color: "#f59e0b" },
              ]}
            />
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_1fr_1.35fr]">
        <Panel title={sh.recommendations} aside={<Target className="h-5 w-5 text-violet-500" />}>
          <ul className="space-y-3">
            {recommendations(list).map((key) => (
              <li key={key} className="flex items-start gap-3 rounded-2xl bg-gradient-to-l from-violet-50 to-blue-50 px-4 py-3 text-sm leading-relaxed text-gray-700">
                <ListChecks className="mt-0.5 h-5 w-5 shrink-0 text-violet-500" />
                {sh.recommend[key]}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title={sh.insights} aside={<Lightbulb className="h-5 w-5 text-amber-500" />}>
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{sh.noInsights}</p>
          ) : (
            <ul className="space-y-3">
              {list.slice(0, 4).map((item, index) => (
                <InsightRow key={index} item={item} />
              ))}
            </ul>
          )}
        </Panel>
        {ctx.reviews.length > 0 ? (
          <Panel title={p.support} aside={support.length > 0 ? <Pill tone="blue">{p.supportCount(support.length)}</Pill> : null}>
            {support.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">{p.supportNone}</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-l from-violet-50 to-blue-50 text-xs text-gray-500">
                  <tr>
                    <th className="rounded-s-xl px-3 py-2 text-start font-semibold">{p.supportHead.student}</th>
                    <th className="px-3 py-2 text-start font-semibold">{p.supportHead.level}</th>
                    <th className="rounded-e-xl px-3 py-2 text-start font-semibold">{p.supportHead.need}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {support.slice(0, 6).map((row) => (
                    <tr key={row.studentId}>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-gray-800">
                        <User className="me-1.5 inline h-4 w-4 text-blue-500" />
                        {nameOf(row.studentId)}
                      </td>
                      <td className="px-3 py-2.5">{row.level ? <LevelBadge level={row.level} /> : null}</td>
                      <td className="px-3 py-2.5 text-gray-600">{row.weakest ? p.domainNames[row.weakest] : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        ) : (
          <Panel title={`${p.support} · ${p.readingSupport}`} aside={follow.length > 0 ? <Pill tone="orange">{sh.followUpCount(follow.length)}</Pill> : null}>
            {follow.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-500">{sh.followUpNone}</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-l from-violet-50 to-blue-50 text-xs text-gray-500">
                  <tr>
                    <th className="rounded-s-xl px-3 py-2 text-start font-semibold">{sh.followUpHead.student}</th>
                    <th className="rounded-e-xl px-3 py-2 text-start font-semibold">{sh.followUpHead.reason}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {follow.slice(0, 6).map((row) => (
                    <tr key={row.studentId}>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-gray-800">
                        <User className="me-1.5 inline h-4 w-4 text-blue-500" />
                        {nameOf(row.studentId)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="flex flex-wrap gap-1">
                          {row.reasons.map((reason, index) => (
                            <Pill key={index} tone={reason.kind === "overdue" ? "red" : reason.kind === "inactive" ? "orange" : "gray"}>
                              {reason.kind === "inactive"
                                ? sh.reason.inactive(reason.days)
                                : reason.kind === "overdue"
                                  ? sh.reason.overdue(reason.title)
                                  : sh.reason[reason.kind]}
                            </Pill>
                          ))}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}

function InsightRow({ item }: { item: Insight }) {
  const t = useMessages().shell.insight;
  const tone = toneOf(item);
  const text = (() => {
    switch (item.kind) {
      case "activity_up":
      case "activity_down":
        return t[item.kind](item.percent);
      case "inactive":
        return t.inactive(item.count, item.days);
      case "due_soon":
        return t.due_soon(item.title, item.days, item.notDone);
      case "overdue":
        return t.overdue(item.title, item.notDone);
      case "all_done":
        return t.all_done(item.title);
      default:
        return t[item.kind](item.count);
    }
  })();
  const style =
    tone === "good"
      ? { box: "bg-emerald-50", icon: <ThumbsUp className="h-5 w-5 text-emerald-600" /> }
      : tone === "act"
        ? { box: "bg-rose-50", icon: <AlertTriangle className="h-5 w-5 text-rose-600" /> }
        : { box: "bg-amber-50", icon: <Lightbulb className="h-5 w-5 text-amber-600" /> };
  return (
    <li className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-sm leading-relaxed text-gray-700 ${style.box}`}>
      <span className="mt-0.5 shrink-0">{style.icon}</span>
      {text}
    </li>
  );
}

type RecommendKey = "overdue" | "inactive" | "due_soon" | "activity_down" | "waiting_accounts" | "no_accounts" | "keep";

function recommendations(list: Insight[]): RecommendKey[] {
  const keys = new Set<RecommendKey>();
  for (const item of list) {
    if (item.kind === "overdue" || item.kind === "inactive" || item.kind === "due_soon" || item.kind === "activity_down" || item.kind === "waiting_accounts" || item.kind === "no_accounts") {
      keys.add(item.kind);
    }
  }
  return keys.size === 0 ? ["keep"] : [...keys].slice(0, 3);
}

/* ---------- 01 Overview ---------- */

export function OverviewTab({ ctx }: { ctx: ReportContext }) {
  const all = useMessages();
  const m = all.staff.reports;
  const d = all.staff.dashboard;
  const ids = ctx.roster.students.map((student) => student.id);
  const now = inRange(ctx.events, ctx.range.from, ctx.range.to);
  const before = ctx.range.prevFrom ? inRange(ctx.events, ctx.range.prevFrom, ctx.range.prevTo) : null;
  const active = activeStudents(now);
  const pages = pagesOf(now);
  const days = studentDays(now);
  const buckets = series(now, ctx.range.from, ctx.range.to);
  const weekly = daysBetween(ctx.range.from, ctx.range.to) > 31;
  const heatDays = Math.min(35, daysBetween(ctx.range.from, ctx.range.to));
  const dayList = Array.from({ length: heatDays }, (_, i) => addDays(ctx.range.to, -(heatDays - 1 - i)));
  const grid = heatmap(ctx.events, ids, dayList);
  const nameOf = nameIn(ctx.roster);
  const legend = [
    { label: all.siraj.assignments.statusLabel.completed, className: "bg-gradient-to-l from-emerald-600 to-teal-400" },
    { label: all.siraj.assignments.statusLabel.reading, className: "bg-gradient-to-l from-orange-500 to-amber-400" },
    { label: all.siraj.assignments.statusLabel.not_started, className: "bg-gray-200" },
  ];
  const [trend, setTrend] = useState<"pages" | "students">("pages");
  // Pages read on each day of the week (Sunday first), in the chosen period.
  const weekdayPages = m.weekdayNames.map((_, day) => pagesOf(now.filter((event) => new Date(`${event.readOn}T00:00:00Z`).getUTCDay() === day)));
  const busiest = Math.max(...weekdayPages);
  const mix = ctx.stats.perAssignment.reduce(
    (sum, row) => ({
      completed: sum.completed + row.summary.completed,
      reading: sum.reading + row.summary.reading,
      notStarted: sum.notStarted + row.summary.notStarted,
    }),
    { completed: 0, reading: 0, notStarted: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="siraj-rise grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Users}
          tone="orange"
          label={m.kpi.active}
          value={active}
          caption={m.kpi.activeOf(active, ids.length)}
          ring={ids.length === 0 ? 0 : Math.round((active / ids.length) * 100)}
          delta={change(active, before ? activeStudents(before) : null)}
          source={m.kpi.activeSource}
        />
        <Kpi
          icon={FileText}
          tone="blue"
          label={m.kpi.pages}
          value={pages}
          caption={m.kpi.pagesNote}
          delta={change(pages, before ? pagesOf(before) : null)}
          source={m.kpi.pagesSource}
        />
        <Kpi
          icon={CalendarDays}
          tone="green"
          label={m.kpi.days}
          value={days}
          caption={m.kpi.daysNote(active === 0 ? "0" : (days / active).toFixed(1))}
          delta={change(days, before ? studentDays(before) : null)}
          source={m.kpi.daysSource}
        />
        <Kpi
          icon={Target}
          tone="purple"
          label={m.kpi.completion}
          value={ctx.stats.completion === null ? "—" : `${ctx.stats.completion}%`}
          caption={ctx.stats.pairs === 0 ? d.noAssignments : m.kpi.completionNote(ctx.stats.done, ctx.stats.pairs)}
          ring={ctx.stats.completion}
          source={m.kpi.completionSource}
        />
      </div>

      <Panel
        delay={80}
        title={`${m.trend} · ${m.trendNote(weekly)}`}
        aside={
          <div role="tablist" className="flex rounded-full bg-gray-100 p-1 text-xs font-semibold">
            {(
              [
                ["pages", m.linePages],
                ["students", m.lineStudents],
              ] as const
            ).map(([key, text]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={trend === key}
                onClick={() => setTrend(key)}
                className={`rounded-full px-3.5 py-1.5 transition-all ${
                  trend === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {text}
              </button>
            ))}
          </div>
        }
      >
        {now.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">{m.noActivity}</p>
        ) : (
          <ColumnChart
            key={trend}
            labels={buckets.map((bucket) => shortDay(bucket.from))}
            values={buckets.map((bucket) => (trend === "pages" ? bucket.pages : bucket.students))}
            label={trend === "pages" ? m.linePages : m.lineStudents}
            from={trend === "pages" ? "#f97316" : "#2563eb"}
            to={trend === "pages" ? "#fcd34d" : "#7dd3fc"}
            averageLabel={m.average}
          />
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel delay={160} title={d.byAssignment} aside={<Legend items={legend} />} className="lg:col-span-2">
          {ctx.stats.perAssignment.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{d.noAssignments}</p>
          ) : (
            <ul className="space-y-5">
              {ctx.stats.perAssignment.map((row) => (
                <li key={row.id} className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold text-gray-800">{row.title}</span>
                    <span className="text-xs text-gray-500">
                      {d.doneOf(row.summary.completed, row.summary.total)}
                      {row.dueOn ? ` · ${all.siraj.assignments.due(row.dueOn)}` : ""}
                    </span>
                  </div>
                  <StackedBar
                    segments={[
                      { value: row.summary.completed, label: legend[0]!.label, className: legend[0]!.className },
                      { value: row.summary.reading, label: legend[1]!.label, className: legend[1]!.className },
                      { value: row.summary.notStarted, label: legend[2]!.label, className: legend[2]!.className },
                    ]}
                  />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel delay={220} title={d.topReaders}>
          <Leaderboard
            rows={byStudent(now, ids)
              .filter((row) => row.pages > 0)
              .slice(0, 5)
              .map((row) => ({ name: nameOf(row.studentId), value: row.pages, note: m.compareRow(row.days, row.texts) }))}
            unit={m.pagesUnit}
            empty={m.noActivity}
          />
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel delay={280} title={m.statusMix}>
          {ctx.stats.pairs === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{d.noAssignments}</p>
          ) : (
            <Donut
              center={`${ctx.stats.completion ?? 0}%`}
              centerNote={m.statusMixCenter}
              slices={[
                { label: legend[0]!.label, value: mix.completed, color: "#10b981" },
                { label: legend[1]!.label, value: mix.reading, color: "#f97316" },
                { label: legend[2]!.label, value: mix.notStarted, color: "#cbd5e1" },
              ]}
            />
          )}
        </Panel>
        <Panel delay={340} title={`${m.weekdays} · ${m.weekdaysNote}`}>
          {busiest === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.noActivity}</p>
          ) : (
            <>
              <ColumnChart
                labels={m.weekdayNames}
                values={weekdayPages}
                label={m.linePages}
                from="#7c3aed"
                to="#e879f9"
                averageLabel={m.average}
                rightToLeft
                width={620}
                height={250}
              />
              <p className="mt-3 text-center text-sm font-semibold text-violet-700">
                {m.busiestDay(m.weekdayNames[weekdayPages.indexOf(busiest)]!)}
              </p>
            </>
          )}
        </Panel>
      </div>

      <Panel delay={400} title={`${m.heat} · ${m.heatNote(heatDays)}`} aside={<HeatLegend less={m.heatLess} more={m.heatMore} />}>
        <Heatmap
          rows={ctx.roster.students.map((student) => ({ name: student.displayName, values: grid.get(student.id) ?? [] }))}
          days={dayList}
          dayLabel={shortDay}
          cellTitle={(name, day, value) => m.heatCell(name, shortDay(day), value)}
        />
      </Panel>
    </div>
  );
}

function Kpi({
  delta,
  source,
  ...card
}: Parameters<typeof KpiCard>[0] & { delta?: number | null; source: string }) {
  const m = useMessages().staff.reports;
  return (
    <KpiCard
      {...card}
      badge={
        <>
          {delta !== undefined ? <Delta value={delta} note={m.vsPrevious} /> : null}
          <Source text={source} />
        </>
      }
    />
  );
}

/* ---------- 02 Students ---------- */

export function StudentsTab({ ctx, table }: { ctx: ReportContext; table: ReactNode }) {
  const m = useMessages().staff.reports;
  const [open, setOpen] = useState<string | null>(null);
  const ids = ctx.roster.students.map((student) => student.id);
  const now = inRange(ctx.events, ctx.range.from, ctx.range.to);
  const nameOf = nameIn(ctx.roster);
  const ranking = byStudent(now, ids);
  return (
    <div className="space-y-6">
      <Panel title={m.compare} aside={<span className="text-xs text-gray-500">{m.compareNote}</span>}>
        <HBars
          rows={ranking.map((row) => ({
            key: row.studentId,
            label: nameOf(row.studentId),
            value: row.pages,
            note: m.compareRow(row.days, row.texts),
          }))}
          onSelect={setOpen}
        />
      </Panel>
      {table}
      {open ? <StudentProfile ctx={ctx} studentId={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function StudentProfile({ ctx, studentId, onClose }: { ctx: ReportContext; studentId: string; onClose: () => void }) {
  const all = useMessages();
  const m = all.staff.reports;
  const mine = ctx.events.filter((event) => event.studentId === studentId);
  const now = inRange(mine, ctx.range.from, ctx.range.to);
  const buckets = series(now, ctx.range.from, ctx.range.to);
  const name = nameIn(ctx.roster)(studentId);
  const assigned = ctx.assignments
    .filter((item) => item.archivedAt === null)
    .map((item) => ({ text: item.text, progress: progressOf(item, studentId), kind: m.profile.assigned }));
  const free: { text: SirajText; progress: SirajProgress | undefined; kind: string }[] = ctx.free
    .filter((row) => row.progress.studentId === studentId)
    .map((row) => ({ text: row.text, progress: row.progress, kind: m.profile.free }));
  const texts = [...assigned, ...free];
  return (
    <Modal title={m.profile.title(name)} onClose={onClose} wide>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: m.kpi.pages, value: pagesOf(now) },
          { label: m.kpi.days, value: new Set(now.map((event) => event.readOn)).size },
          { label: m.profile.texts, value: new Set(now.map((event) => event.textId)).size },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl bg-gradient-to-br from-orange-50 to-blue-50 p-4 text-center">
            <p className="text-3xl font-extrabold text-gray-900">{item.value}</p>
            <p className="text-xs text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>
      {now.length > 0 ? (
        <LineChart
          height={180}
          labels={buckets.map((bucket) => shortDay(bucket.from))}
          series={[{ label: m.linePages, values: buckets.map((bucket) => bucket.pages), color: "#f97316" }]}
        />
      ) : (
        <p className="py-4 text-center text-sm text-gray-500">{m.noActivity}</p>
      )}
      <h4 className="font-bold">{m.profile.texts}</h4>
      {texts.length === 0 ? (
        <p className="text-sm text-gray-500">{m.profile.none}</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {texts.map((row, index) => {
            const status = readingStatus(row.progress);
            return (
              <li key={`${row.text.id}-${index}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-orange-500" />
                  <span className="font-medium">{row.text.title}</span>
                  <Pill tone="gray">{row.kind}</Pill>
                </span>
                <span className="flex items-center gap-2">
                  <Pill tone={status === "completed" ? "green" : status === "reading" ? "orange" : "gray"}>
                    {all.siraj.assignments.statusLabel[status]}
                  </Pill>
                  <span className="w-10 text-end text-xs text-gray-500">
                    {row.progress ? `${percentRead(row.progress, row.text.pageCount)}%` : "—"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

/* ---------- 03 Reading analysis ---------- */

export function ReadingTab({ ctx }: { ctx: ReportContext }) {
  const all = useMessages();
  const m = all.staff.reports;
  const ids = ctx.roster.students.map((student) => student.id);
  const now = inRange(ctx.events, ctx.range.from, ctx.range.to);
  const genreOf = (id: string) => ctx.library.find((text) => text.id === id)?.genre;
  const titleOf = (id: string) => ctx.library.find((text) => text.id === id)?.title ?? "";
  const shelves = byShelf(now, genreOf);
  const bands = regularity(now, ids);
  const top = topTexts(now);
  const splitTotal = shelves.assigned + shelves.free;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={m.shelves}>
          {shelves.shelves.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.noActivity}</p>
          ) : (
            <HBars
              rows={shelves.shelves
                .sort((a, b) => b.pages - a.pages)
                .map((row) => ({
                  key: row.genre,
                  label: all.siraj.shelf[row.genre],
                  value: row.pages,
                  note: m.textRow(row.readers),
                  tone: "from-emerald-600 to-teal-400",
                }))}
            />
          )}
        </Panel>
        <Panel title={m.texts}>
          {top.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.noActivity}</p>
          ) : (
            <HBars
              rows={top.map((row) => ({
                key: row.textId,
                label: titleOf(row.textId),
                value: row.readers,
                note: m.pagesUnit(row.pages),
                tone: "from-violet-600 to-fuchsia-400",
              }))}
            />
          )}
        </Panel>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel title={m.regularity} className="lg:col-span-2" aside={<Source text={m.regularityNote} />}>
          <div className="grid grid-cols-4 items-end gap-4">
            {(["none", "once", "some", "regular"] as const).map((band, index) => {
              const value = bands[band];
              const height = ids.length === 0 ? 0 : (value / ids.length) * 100;
              const tones = ["from-gray-300 to-gray-200", "from-amber-400 to-amber-300", "from-orange-500 to-amber-400", "from-emerald-600 to-teal-400"];
              return (
                <div key={band} className="flex flex-col items-center gap-2">
                  <span className="text-lg font-extrabold text-gray-800">{value}</span>
                  <div className="flex h-40 w-full items-end overflow-hidden rounded-2xl bg-gray-50">
                    <div className={`w-full rounded-2xl bg-gradient-to-t ${tones[index]} transition-all duration-700`} style={{ height: `${height}%` }} />
                  </div>
                  <span className="text-center text-xs text-gray-500">{m.regularityBands[band]}</span>
                </div>
              );
            })}
          </div>
        </Panel>
        <Panel title={m.split}>
          {splitTotal === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.noActivity}</p>
          ) : (
            <div className="space-y-4">
              <StackedBar
                segments={[
                  { value: shelves.assigned, label: m.splitAssigned, className: "bg-gradient-to-l from-blue-600 to-sky-400" },
                  { value: shelves.free, label: m.splitFree, className: "bg-gradient-to-l from-orange-500 to-amber-400" },
                ]}
              />
              {[
                { label: m.splitAssigned, value: shelves.assigned, dot: "bg-blue-600" },
                { label: m.splitFree, value: shelves.free, dot: "bg-orange-500" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-gray-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${row.dot}`} />
                    {row.label}
                  </span>
                  <span className="font-bold text-gray-800">
                    {m.pagesUnit(row.value)} · {Math.round((row.value / splitTotal) * 100)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

/* ---------- 04 ACALA ---------- */


