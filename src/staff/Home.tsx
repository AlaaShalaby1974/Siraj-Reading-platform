/**
 * The staff home page (the owner's second design, 28 Dec 2026): no shortcut tiles (the side menu already
 * holds the sections). A quick look at the class, the assignment being read now, today's tasks drawn from
 * real records, upcoming due dates, the newest texts in the library and quick actions.
 */
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Download,
  Square,
  TrendingUp,
  Users,
} from "lucide-react";
import { useRef } from "react";
import type { ReactNode } from "react";
import { Ring } from "@/components/stats";
import { change, inRange, pagesOf } from "@/lib/analytics";
import { classAnswerKeysQueryOptions } from "@/lib/data";
import { followUps } from "@/lib/insights";
import { useMessages } from "@/lib/messages";
import { meetsPercent } from "@/lib/performance";
import { classSummary, todayInDubai } from "@/lib/siraj";
import type { ReportContext } from "./Reports";

export type HomeTarget = "reading" | "assignments" | "students" | "reports" | "acala" | "content" | "settings" | "analytics";

const dayMs = 86_400_000;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayMs);
const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

export function HomeView({
  ctx,
  workspaceId,
  onOpen,
  onExport,
  onAddStory,
}: {
  ctx: ReportContext;
  workspaceId: string;
  onOpen: (view: HomeTarget) => void;
  onExport: () => void;
  onAddStory?: () => void;
}) {
  const all = useMessages();
  const d = all.dash;
  const ids = ctx.roster.students.map((student) => student.id);
  const today = todayInDubai();
  const now = inRange(ctx.events, ctx.range.from, ctx.range.to);
  const before = ctx.range.prevFrom ? inRange(ctx.events, ctx.range.prevFrom, ctx.range.prevTo) : null;
  const growth = change(pagesOf(now), before ? pagesOf(before) : null);
  const perf = meetsPercent(ctx.reviews);
  const live = ctx.assignments.filter((item) => item.archivedAt === null);
  const current = [...live].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  const currentSummary = current ? classSummary(current, ids) : null;
  const currentPercent = currentSummary && ids.length > 0 ? Math.round((currentSummary.completed / ids.length) * 100) : 0;
  const upcoming = live
    .filter((item) => item.dueOn !== null && item.dueOn >= today)
    .sort((a, b) => (a.dueOn ?? "").localeCompare(b.dueOn ?? ""))
    .slice(0, 3);
  const fresh = [...ctx.library].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")).slice(0, 8);

  // Today's tasks, from records only.
  const { data: answerKeys } = useSuspenseQuery(classAnswerKeysQueryOptions(workspaceId, live.map((item) => item.id)));
  const reviewed = new Set(ctx.reviews.map((row) => `${row.assignmentId}:${row.studentId}:${row.ordinal}`));
  const awaiting = answerKeys.filter((row) => !reviewed.has(`${row.assignment_id}:${row.student_id}:${row.question_ordinal}`)).length;
  const inactive = followUps({ studentIds: ids, accounts: ctx.accounts, assignments: ctx.assignments, events: ctx.events, today }).filter((row) =>
    row.reasons.some((reason) => reason.kind === "inactive"),
  ).length;
  const dueSoon = upcoming.find((item) => daysBetween(today, item.dueOn ?? today) <= 3 && classSummary(item, ids).completed < ids.length);
  const tasks: { label: string; done: boolean; open: HomeTarget }[] = [
    { label: awaiting > 0 ? d.task.review(awaiting) : d.task.reviewDone, done: awaiting === 0, open: "assignments" },
    ...(dueSoon ? [{ label: d.task.due(dueSoon.text.title, daysBetween(today, dueSoon.dueOn ?? today)), done: false, open: "assignments" as const }] : []),
    { label: inactive > 0 ? d.task.inactive(inactive) : d.task.inactiveDone, done: inactive === 0, open: "students" },
    { label: live.length === 0 ? d.task.assign : d.task.assignDone, done: live.length > 0, open: "assignments" },
  ];

  const strip = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => strip.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  const dateChip = (iso: string) => {
    const date = new Date(`${iso}T00:00:00Z`);
    return (
      <span className="w-24 shrink-0 rounded-xl bg-violet-50 px-2 py-1 text-center text-xs font-bold leading-tight text-indigo-950">
        {WEEKDAYS[date.getUTCDay()]}
        <span className="block font-semibold text-gray-600">
          {date.getUTCDate()} {MONTHS[date.getUTCMonth()]}
        </span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_1.1fr_1fr]">
        <Box title={d.classQuick} icon={BarChart3} footer={<LinkButton onClick={() => onOpen("analytics")}>{d.detailed}</LinkButton>}>
          <div className="flex items-center justify-between gap-4">
            <ul className="flex-1 space-y-4 text-sm">
              <Stat icon={Users} tone="text-violet-600" value={String(ids.length)} label={all.shell.kpi.total} />
              <Stat
                icon={CheckCircle2}
                tone="text-violet-600"
                value={ctx.stats.completion === null ? "—" : `${ctx.stats.completion}%`}
                label={all.staff.reports.kpi.completion}
              />
              <Stat
                icon={TrendingUp}
                tone="text-emerald-600"
                value={growth === null ? "—" : `${growth > 0 ? "+" : ""}${Math.max(-100, Math.min(300, growth))}%`}
                valueTone="text-emerald-600"
                label={all.shell.kpi.growth}
              />
            </ul>
            <Ring value={perf} size={124} stroke={14}>
              <span className="text-center">
                <span className="block text-2xl font-extrabold text-indigo-950">{perf === null ? "—" : `${perf}%`}</span>
                <span className="block text-[11px] text-gray-500">{d.perfShort}</span>
              </span>
            </Ring>
          </div>
        </Box>

        <Box title={d.current} icon={BookOpen}>
          {current && currentSummary ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3">
                <div className="h-32 w-28 shrink-0 overflow-hidden rounded-xl bg-violet-100 shadow-md">
                  {current.text.coverPath ? <img src={current.text.coverPath} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-xl font-extrabold text-indigo-950">{current.text.title}</p>
                  <p className="text-xs text-gray-500">
                    {all.siraj.stage[current.text.stage]} · {all.siraj.pages(current.text.pageCount)}
                  </p>
                  <p className="text-xs text-gray-500">{d.continueProgress(currentSummary.completed, ids.length)}</p>
                  <button
                    type="button"
                    onClick={() => onOpen("assignments")}
                    className="mt-1 flex items-center gap-2 rounded-full bg-gradient-to-l from-violet-700 to-indigo-600 px-5 py-1.5 text-sm font-bold text-white shadow-md"
                  >
                    {d.openAssignment}
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <span className="font-bold text-gray-700">
                  {d.progressLabel}: {currentPercent}%
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-violet-100">
                  <div className="h-full rounded-full bg-gradient-to-l from-violet-700 to-indigo-500" style={{ width: `${currentPercent}%` }} />
                </div>
              </div>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-gray-500">{d.continueNone}</p>
          )}
        </Box>

        <Box title={d.tasks} icon={ClipboardList} footer={<LinkButton onClick={() => onOpen("assignments")}>{d.allTasks}</LinkButton>}>
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.label}>
                <button
                  type="button"
                  onClick={() => onOpen(task.open)}
                  className="flex w-full items-center gap-3 rounded-xl border border-gray-100 px-3 py-2.5 text-start text-sm font-semibold text-gray-800 hover:bg-violet-50"
                >
                  {task.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /> : <Square className="h-5 w-5 shrink-0 text-violet-400" />}
                  <span className={task.done ? "text-gray-500" : ""}>{task.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </Box>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Box title={d.suggested} icon={BookOpen}>
          {fresh.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">{all.siraj.library.empty}</p>
          ) : (
            <div className="flex items-center gap-2">
              <ArrowButton onClick={() => scroll(1)} label="›">
                <ChevronRight className="h-5 w-5" />
              </ArrowButton>
              <div ref={strip} className="flex flex-1 snap-x gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none]">
                {fresh.map((text) => (
                  <button
                    key={text.id}
                    type="button"
                    onClick={() => onOpen("reading")}
                    className="w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-gray-100 bg-white text-start shadow-md transition-transform hover:-translate-y-1"
                  >
                    <div className="h-28 bg-violet-100">
                      {text.coverPath ? <img src={text.coverPath} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}
                    </div>
                    <p className="flex items-center gap-1.5 px-3 py-2.5 text-sm font-bold text-indigo-950">
                      <Bookmark className="h-4 w-4 shrink-0 text-violet-500" />
                      <span className="truncate">{text.title}</span>
                    </p>
                  </button>
                ))}
              </div>
              <ArrowButton onClick={() => scroll(-1)} label="‹">
                <ChevronLeft className="h-5 w-5" />
              </ArrowButton>
            </div>
          )}
        </Box>

        <Box title={d.upcoming} icon={CalendarDays} footer={<LinkButton onClick={() => onOpen("assignments")}>{d.fullSchedule}</LinkButton>}>
          {upcoming.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">{d.upcomingNone}</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((item) => (
                <li key={item.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                  <BookOpen className="h-6 w-6 shrink-0 text-amber-500" />
                  <span className="flex-1 font-bold text-gray-800">{item.text.title}</span>
                  {dateChip(item.dueOn ?? today)}
                </li>
              ))}
            </ul>
          )}
        </Box>
      </div>

      <div className="flex flex-wrap items-center justify-start gap-4 rounded-3xl border border-violet-100 bg-gradient-to-l from-violet-50 to-white p-4 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
        <Action icon={Download} onClick={onExport}>
          {d.actions.export}
        </Action>
        <Action icon={BarChart3} onClick={() => onOpen("reports")}>
          {d.actions.report}
        </Action>
        <Action icon={ClipboardCheck} onClick={() => onOpen("assignments")}>
          {d.actions.assign}
        </Action>
        {onAddStory ? (
          <Action icon={BookOpen} onClick={onAddStory}>
            {d.actions.story}
          </Action>
        ) : null}
      </div>
    </div>
  );
}

function Box({ title, icon: Icon, footer, children }: { title: string; icon: typeof Users; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
      <h3 className="flex items-center gap-2 text-xl font-extrabold text-indigo-950">
        <Icon className="h-6 w-6 text-violet-600" />
        {title}
      </h3>
      <div className="flex-1">{children}</div>
      {footer ? <div>{footer}</div> : null}
    </section>
  );
}

function Stat({ icon: Icon, tone, value, label, valueTone = "text-indigo-950" }: { icon: typeof Users; tone: string; value: string; label: string; valueTone?: string }) {
  return (
    <li className="flex items-center gap-3">
      <Icon className={`h-5 w-5 shrink-0 ${tone}`} />
      <span className={`w-14 text-lg font-extrabold ${valueTone}`}>{value}</span>
      <span className="font-semibold text-gray-700">{label}</span>
    </li>
  );
}

function LinkButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100">
      {children}
      <ArrowLeft className="h-3.5 w-3.5" />
    </button>
  );
}

function Action({ icon: Icon, onClick, children }: { icon: typeof Users; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-w-44 items-center justify-center gap-3 rounded-2xl border border-violet-100 bg-white px-6 py-3.5 text-base font-extrabold text-indigo-950 shadow-[0_4px_14px_rgba(76,29,149,0.10)] transition-transform hover:-translate-y-0.5"
    >
      <Icon className="h-6 w-6 text-violet-600" />
      {children}
    </button>
  );
}

function ArrowButton({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="shrink-0 rounded-full border border-violet-200 bg-white p-2 text-violet-600 shadow-sm hover:bg-violet-50">
      {children}
    </button>
  );
}
