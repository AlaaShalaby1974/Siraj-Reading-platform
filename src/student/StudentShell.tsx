/**
 * The student's app (the owner's design, 28 Dec 2026): a side menu (home, my library, my assignments,
 * my progress, my badges, challenges), reading points and the reader's rank (reading activity, never a
 * performance level), and the comprehension level from the teacher's released reviews only.
 */
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Flag,
  Home,
  Library,
  Lock,
  Lightbulb,
  MessageSquareText,
  Play,
  Star,
  Target,
  Trophy,
  Megaphone,
} from "lucide-react";
import { Suspense, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Ring } from "@/components/stats";
import { Card, Spinner } from "@/components/ui";
import { LevelBadge } from "@/components/Level";
import {
  classEventsQueryOptions,
  studentAnnouncementsQueryOptions,
  studentClassQueryOptions,
  studentHomeQueryOptions,
  studentLibraryQueryOptions,
  studentResultsQueryOptions,
} from "@/lib/data";
import type { SirajAssignment, SirajText, StudentSession } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { DOMAINS } from "@/lib/performance";
import { progressOf, todayInDubai } from "@/lib/siraj";
import type { Badge, FinishedText } from "@/lib/student-progress";
import {
  activityOf,
  badges,
  challengeHistory,
  comprehensionPercent,
  readerRank,
  readingPoints,
  tipOfDay,
  weeklyChallenge,
} from "@/lib/student-progress";
import { AssignedReader, FreeReader, ReaderShell, StudentAssignments, StudentLibrary, StudentQuestions } from "./StudentApp";

type View = "home" | "library" | "assignments" | "progress" | "badges" | "challenges";
type Opened = { kind: "assignment"; assignmentId: string } | { kind: "free"; text: SirajText };

const NAV: { view: View; icon: typeof Home }[] = [
  { view: "home", icon: Home },
  { view: "library", icon: Library },
  { view: "assignments", icon: ClipboardCheck },
  { view: "progress", icon: BarChart3 },
  { view: "badges", icon: Award },
  { view: "challenges", icon: Flag },
];


const shortDate = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;

/** Everything the student pages read, computed once. */
function useStudentData(student: StudentSession) {
  const { data: assignments } = useSuspenseQuery(studentHomeQueryOptions(student.workspaceId));
  const { data: library } = useSuspenseQuery(studentLibraryQueryOptions(student.studentId));
  const { data: events } = useSuspenseQuery(classEventsQueryOptions(student.workspaceId, [student.studentId]));
  const { data: results } = useSuspenseQuery(studentResultsQueryOptions(student.studentId));
  const { data: announcements } = useSuspenseQuery(studentAnnouncementsQueryOptions(student.workspaceId));
  const today = todayInDubai();
  const textById = new Map(library.texts.map((text) => [text.id, text]));
  const assignedRows = assignments.map((assignment) => ({ assignment, progress: progressOf(assignment, student.studentId) }));
  const finished: FinishedText[] = [
    ...assignedRows.flatMap(({ assignment, progress }) =>
      progress?.completedAt ? [{ textId: assignment.text.id, theme: assignment.text.theme, completedAt: progress.completedAt }] : [],
    ),
    ...library.reading.flatMap((row) =>
      row.progress.completedAt ? [{ textId: row.textId, theme: textById.get(row.textId)?.theme ?? null, completedAt: row.progress.completedAt }] : [],
    ),
  ];
  const activity = activityOf(events);
  const points = readingPoints({ newPages: activity.newPages, finished: finished.length, answers: results.answers });
  const rank = readerRank(points);
  const live = assignments.filter((item) => item.archivedAt === null);
  const assignmentsDone = live.filter((item) => progressOf(item, student.studentId)?.completedAt).length;

  // What to continue: the open reading touched last, else the first assignment not started.
  const openReads = [
    ...assignedRows
      .filter(({ assignment, progress }) => assignment.archivedAt === null && progress && !progress.completedAt)
      .map(({ assignment, progress }) => ({ opened: { kind: "assignment", assignmentId: assignment.id } as Opened, text: assignment.text, progress })),
    ...library.reading
      .filter((row) => !row.progress.completedAt && textById.has(row.textId))
      .map((row) => ({ opened: { kind: "free", text: textById.get(row.textId)! } as Opened, text: textById.get(row.textId)!, progress: row.progress })),
  ].sort((a, b) => (b.progress?.lastReadAt ?? "").localeCompare(a.progress?.lastReadAt ?? ""));
  const notStarted = live.find((item) => !progressOf(item, student.studentId));
  const next = openReads[0] ?? (notStarted ? { opened: { kind: "assignment", assignmentId: notStarted.id } as Opened, text: notStarted.text, progress: undefined } : null);

  return {
    announcements,
    assignments,
    live,
    library,
    results,
    today,
    finished,
    activity,
    points,
    rank,
    assignmentsDone,
    next,
    challenge: weeklyChallenge(finished, today),
    history: challengeHistory(finished, today),
    badgeList: badges({ finished, readingDays: activity.readingDays, answeredAssignments: results.answeredAssignments, today }),
    comprehension: comprehensionPercent(results.reviews.map((row) => row.level)),
  };
}

export function StudentShell({ student }: { student: StudentSession }) {
  return (
    <Suspense fallback={<Spinner />}>
      <Shell student={student} />
    </Suspense>
  );
}

function Shell({ student }: { student: StudentSession }) {
  const all = useMessages();
  const m = all.siraj.student;
  const [view, setView] = useState<View>("home");
  const [opened, setOpened] = useState<Opened | null>(null);
  const data = useStudentData(student);
  const firstName = student.displayName.trim().split(/\s+/)[0] ?? student.displayName;

  return (
    <div className="flex flex-col gap-6 pt-4 pb-6 sm:py-6 lg:flex-row-reverse lg:items-start">
      <div className="min-w-0 flex-1 space-y-6">
        <section className="relative overflow-hidden rounded-3xl border border-violet-100 bg-violet-50 shadow-[0_8px_30px_rgba(76,29,149,0.12)] lg:h-[172px]">
          <picture>
            <source media="(min-width: 1024px) and (max-width: 1599px)" srcSet="/header-banner-laptop.webp" />
            <img src="/header-banner.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-right lg:object-left" />
          </picture>
          <div className="relative flex min-h-[110px] flex-col justify-center gap-1 px-5 py-4 sm:min-h-[180px] sm:gap-2 sm:px-8 sm:py-5 lg:h-full lg:min-h-0 lg:w-fit lg:pe-28 lg:[text-shadow:0_0_10px_rgba(255,255,255,1),0_0_18px_rgba(255,255,255,0.9)]">
            <h1 className="text-2xl font-extrabold text-indigo-950 sm:text-3xl min-[1340px]:text-4xl">
              {view === "home" ? `${m.welcome(firstName)} 👋` : m.pageTitles[view]}
            </h1>
            <p className={`text-base text-gray-700 sm:block sm:text-lg ${view === "home" ? "" : "hidden"}`}>{m.welcomeLine}</p>
          </div>
        </section>

        {view === "home" ? <HomePage data={data} onRead={setOpened} onView={setView} /> : null}
        {view === "library" ? <StudentLibrary
            student={student}
            onOpen={(text) => setOpened({ kind: "free", text })}
            onOpenAssignment={(assignmentId) => setOpened({ kind: "assignment", assignmentId })}
          /> : null}
        {view === "assignments" ? <StudentAssignments student={student} onOpen={(assignmentId) => setOpened({ kind: "assignment", assignmentId })} /> : null}
        {view === "progress" ? <ProgressPage data={data} student={student} /> : null}
        {view === "badges" ? <BadgesPage data={data} /> : null}
        {view === "challenges" ? <ChallengesPage data={data} /> : null}
      </div>

      <aside className="fixed inset-x-0 bottom-0 z-40 flex shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#1e1b4b] via-[#2e1065] to-[#4c1d95] px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] text-white shadow-[0_-8px_30px_rgba(30,27,75,0.35)] lg:inset-x-auto lg:bottom-auto lg:rounded-3xl lg:p-3 lg:shadow-xl lg:sticky lg:top-24 lg:h-[calc(100vh-7.5rem)] lg:w-60 lg:rounded-s-none lg:rounded-e-3xl">
        <nav className="grid grid-cols-6 gap-0.5 lg:flex lg:flex-col lg:gap-1">
          {NAV.map(({ view: key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setView(key);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              aria-current={view === key ? "page" : undefined}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 text-[11px] font-bold transition-all lg:shrink-0 lg:flex-row lg:gap-3 lg:rounded-2xl lg:px-4 lg:py-3 lg:text-start lg:text-base ${
                view === key ? "bg-gradient-to-l from-violet-600 to-indigo-500 shadow-lg ring-1 ring-white/20" : "text-indigo-100 hover:bg-white/10"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate">{m.nav[key]}</span>
            </button>
          ))}
        </nav>
        <div className="relative mt-auto hidden h-40 overflow-hidden rounded-2xl lg:block">
          <img src="/lantern.png" alt="" className="absolute bottom-3 left-1/2 h-24 w-20 -translate-x-1/2 object-contain opacity-80" />
        </div>
      </aside>

      {opened?.kind === "assignment" ? (
        <Suspense fallback={<ReaderShell />}>
          <AssignedReader assignmentId={opened.assignmentId} student={student} onClose={() => setOpened(null)} />
        </Suspense>
      ) : null}
      {opened?.kind === "free" ? (
        <Suspense fallback={<ReaderShell />}>
          <FreeReader text={opened.text} student={student} onClose={() => setOpened(null)} />
        </Suspense>
      ) : null}
    </div>
  );
}

type Data = ReturnType<typeof useStudentData>;

function HomePage({ data, onRead, onView }: { data: Data; onRead: (opened: Opened) => void; onView: (view: View) => void }) {
  const all = useMessages();
  const m = all.siraj.student;
  const tip = tipOfDay(m.tips, data.today);
  const strip = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => strip.current?.scrollBy({ left: dir * 240, behavior: "smooth" });
  const finishedIds = new Set(data.finished.map((row) => row.textId));
  const discover = data.library.texts.filter((text) => !finishedIds.has(text.id)).slice(0, 10);
  const next = data.next;
  const percent = next?.progress && next.text.pageCount > 0 ? Math.round((next.progress.furthestPage / next.text.pageCount) * 100) : 0;

  const notes = all.announcements;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2.1fr_1fr]">
      <div className="space-y-6">
        {data.announcements.length > 0 ? (
          <section className="rounded-3xl border-2 border-amber-200 bg-gradient-to-l from-amber-50 to-white p-5 shadow-[0_6px_20px_rgba(217,119,6,0.12)]">
            <h3 className="mb-3 flex items-center gap-2 text-xl font-extrabold text-indigo-950">
              <Megaphone className="h-6 w-6 text-amber-500" />
              {notes.studentTitle}
            </h3>
            <ul className="space-y-3">
              {data.announcements.slice(0, 3).map((item) => (
                <li key={item.id} className="rounded-2xl bg-white/80 px-4 py-3">
                  <p className="font-bold text-indigo-950">{item.title}</p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-700">{item.body}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {item.classId ? notes.fromClass : notes.fromSchool} ·{" "}
                    {new Intl.DateTimeFormat("ar-AE", { dateStyle: "medium", timeZone: "Asia/Dubai" }).format(new Date(item.startsAt))}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Box title={m.myReading} icon={BarChart3}>
            <div className="flex items-center justify-between gap-4">
              <ul className="flex-1 space-y-3 text-sm">
                <Row icon={BookMarked} label={m.finished} value={data.finished.length} />
                <Row icon={CheckCircle2} label={m.assignmentsDone} value={`${data.assignmentsDone}/${data.live.length}`} />
                <Row icon={CalendarDays} label={m.readingDays} value={data.activity.readingDays} />
              </ul>
              <Ring value={data.comprehension} size={120} stroke={13}>
                <span className="text-center">
                  <span className="block text-2xl font-extrabold text-indigo-950">{data.comprehension === null ? "—" : `${data.comprehension}%`}</span>
                  <span className="block text-[11px] text-gray-500">{m.comprehension}</span>
                </span>
              </Ring>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {data.comprehension === null ? m.comprehensionNone : m.comprehensionNote(data.results.reviews.length)}
            </p>
            {tip ? (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                <Lightbulb className="mt-0.5 h-6 w-6 shrink-0 text-amber-500" />
                <div>
                  <p className="font-bold text-amber-900">{m.tipTitle}</p>
                  <p className="text-sm text-amber-900/80">{tip}</p>
                </div>
              </div>
            ) : null}
          </Box>

          <Box title={m.continueTitle} icon={BookOpen}>
            {next ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-40 w-32 shrink-0 overflow-hidden rounded-2xl bg-violet-100 shadow-md">
                    {next.text.coverPath ? <img src={next.text.coverPath} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-2xl font-extrabold text-indigo-950">{next.text.title}</p>
                    <p className="text-sm text-gray-600">{all.siraj.pages(next.text.pageCount)}</p>
                    <button
                      type="button"
                      onClick={() => onRead(next.opened)}
                      className="flex items-center gap-2 rounded-2xl bg-gradient-to-l from-violet-700 to-indigo-600 px-6 py-2.5 font-bold text-white shadow-md transition-transform hover:scale-[1.02]"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      {next.progress ? m.continueButton : m.startButton}
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-bold text-gray-700">
                    {m.progressLabel}: {percent}%
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-violet-100">
                    <div className="h-full rounded-full bg-gradient-to-l from-violet-700 to-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-gray-500">{m.continueNone}</p>
            )}
          </Box>
        </div>

        <Box title={m.discover} icon={BookOpen}>
          {discover.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.libraryEmpty}</p>
          ) : (
            <div className="flex items-center gap-2">
              <Arrow onClick={() => scroll(1)}>
                <ChevronRight className="h-5 w-5" />
              </Arrow>
              <div ref={strip} className="flex flex-1 snap-x gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none]">
                {discover.map((text) => (
                  <button
                    key={text.id}
                    type="button"
                    onClick={() => onRead({ kind: "free", text })}
                    className="w-44 shrink-0 snap-start overflow-hidden rounded-2xl border border-gray-100 bg-white text-start shadow-md transition-transform hover:-translate-y-1"
                  >
                    <div className="h-28 bg-violet-100">{text.coverPath ? <img src={text.coverPath} alt="" loading="lazy" className="h-full w-full object-cover" /> : null}</div>
                    <p className="truncate px-3 py-2.5 text-sm font-bold text-indigo-950">{text.title}</p>
                  </button>
                ))}
              </div>
              <Arrow onClick={() => scroll(-1)}>
                <ChevronLeft className="h-5 w-5" />
              </Arrow>
            </div>
          )}
        </Box>
      </div>

      <div className="space-y-6">
        <Challenge data={data} />
        <Box title={m.badgesTitle} icon={Award} footer={<More onClick={() => onView("badges")}>{m.allBadges}</More>}>
          <div className="grid grid-cols-3 gap-3">
            {[...data.badgeList]
              .sort((a, b) => Number(b.earned) - Number(a.earned))
              .slice(0, 3)
              .map((row) => (
                <BadgeTile key={row.badge} badge={row.badge} earned={row.earned} compact />
              ))}
          </div>
        </Box>
      </div>
    </div>
  );
}

function Challenge({ data }: { data: Data }) {
  const m = useMessages().siraj.student;
  const c = data.challenge;
  return (
    <Box title={m.challengeTitle} icon={Target}>
      <div className="flex items-center gap-4 rounded-2xl border border-gray-100 p-4">
        <Trophy className={`h-12 w-12 shrink-0 ${c.met ? "text-amber-500" : "text-amber-300"}`} />
        <div className="flex-1 space-y-2">
          <p className="font-bold text-gray-800">{c.met ? m.challengeMet : m.challengeGoal(c.target)}</p>
          <div className="flex items-center gap-3">
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-violet-100">
              <div className="h-full rounded-full bg-gradient-to-l from-violet-700 to-fuchsia-500" style={{ width: `${(c.done / c.target) * 100}%` }} />
            </div>
            <span dir="ltr" className="text-lg font-extrabold text-indigo-950">
              {c.done} / {c.target}
            </span>
          </div>
          <p className="text-xs text-gray-500">{m.challengeWeek(shortDate(c.from), shortDate(c.to))}</p>
        </div>
      </div>
    </Box>
  );
}

function ProgressPage({ data, student }: { data: Data; student: StudentSession }) {
  const all = useMessages();
  const m = all.siraj.student;
  const d = all.dash;
  const [asking, setAsking] = useState<SirajAssignment | null>(null);
  const byAssignment = [...new Set(data.results.reviews.map((row) => row.assignmentId))].flatMap((id) => {
    const assignment = data.assignments.find((item) => item.id === id);
    return assignment ? [{ assignment, levels: data.results.reviews.filter((row) => row.assignmentId === id).map((row) => row.level) }] : [];
  });
  const rankName = m.rankNames[data.rank.rank - 1] ?? "";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Box title={m.points} icon={Star}>
          <div className="flex items-center gap-5">
            <Ring value={data.rank.progress} size={120} stroke={13} tone="orange">
              <span className="text-center">
                <span className="block text-2xl font-extrabold text-indigo-950">{data.rank.rank}</span>
                <span className="block text-[11px] text-gray-500">{rankName}</span>
              </span>
            </Ring>
            <div className="space-y-2">
              <p className="text-3xl font-extrabold text-amber-600">{data.points.toLocaleString("en")}</p>
              <p className="text-sm text-gray-600">{data.rank.next === null ? m.topRank : m.toNext(data.rank.next - data.points)}</p>
              <p className="text-xs leading-relaxed text-gray-500">{m.pointsRule}</p>
            </div>
          </div>
        </Box>
        <Box title={m.domainsTitle} icon={BarChart3}>
          {data.results.reviews.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{m.resultsNone}</p>
          ) : (
            <ul className="space-y-3">
              {DOMAINS.map((domain) => {
                const levels = data.results.reviews.filter((row) => row.domain === domain).map((row) => row.level);
                const percent = comprehensionPercent(levels);
                return (
                  <li key={domain} className="grid grid-cols-[9rem_1fr_auto] items-center gap-3 text-sm">
                    <span className="font-semibold text-gray-700">{d.domainNames[domain]}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-gradient-to-l from-violet-600 to-fuchsia-400" style={{ width: `${percent ?? 0}%` }} />
                    </div>
                    <span className="w-10 text-end font-bold">{percent === null ? "—" : `${percent}%`}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Box>
      </div>

      <Box title={m.results} icon={MessageSquareText}>
        {byAssignment.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">{m.resultsNone}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {byAssignment.map(({ assignment, levels }) => (
              <li key={assignment.id} className="flex flex-wrap items-center gap-4 py-3">
                <span className="flex-1 font-bold text-indigo-950">{assignment.text.title}</span>
                <span className="flex flex-wrap gap-1">
                  {levels.map((level, index) => (
                    <LevelBadge key={index} level={level} />
                  ))}
                </span>
                <button
                  type="button"
                  onClick={() => setAsking(assignment)}
                  className="rounded-xl border-2 border-violet-200 bg-violet-50 px-4 py-1.5 text-sm font-semibold text-violet-700 hover:bg-violet-100"
                >
                  {m.openAnswers}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Box>
      {asking ? (
        <Suspense fallback={null}>
          <StudentQuestions assignment={asking} student={student} onClose={() => setAsking(null)} />
        </Suspense>
      ) : null}
    </div>
  );
}

function BadgesPage({ data }: { data: Data }) {
  const m = useMessages().siraj.student;
  return (
    <Card className="space-y-6">
      <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-6">
        {data.badgeList.map((row) => (
          <div key={row.badge} className="space-y-2 text-center">
            <BadgeTile badge={row.badge} earned={row.earned} />
            <p className="text-xs text-gray-500">{m.badgeHow[row.badge]}</p>
            <p className={`text-xs font-bold ${row.earned ? "text-emerald-600" : "text-violet-700"}`}>
              {row.earned ? m.earned : m.badgeProgress(row.have, row.need)}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function ChallengesPage({ data }: { data: Data }) {
  const m = useMessages().siraj.student;
  // Past weeks from the first one with any reading; empty weeks before the student started are not shown.
  const past = data.history.slice(1);
  const oldest = past.reduce((at, week, index) => (week.done > 0 ? index : at), -1);
  const weeks = past.slice(0, oldest + 1);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Challenge data={data} />
      <Box title={m.challengeHistory} icon={CalendarDays}>
        {weeks.length === 0 ? <p className="py-4 text-center text-sm text-gray-500">{m.challengeHistoryEmpty}</p> : null}
        <ul className="divide-y divide-gray-100">
          {weeks.map((week) => (
            <li key={week.from} className="flex items-center gap-3 py-2.5 text-sm">
              {week.met ? <Trophy className="h-5 w-5 text-amber-500" /> : <Target className="h-5 w-5 text-gray-300" />}
              <span className="flex-1 text-gray-700">{m.challengeWeek(shortDate(week.from), shortDate(week.to))}</span>
              <span dir="ltr" className="font-bold text-indigo-950">
                {Math.min(week.done, 3)} / 3
              </span>
            </li>
          ))}
        </ul>
      </Box>
    </div>
  );
}

function BadgeTile({ badge, earned, compact = false }: { badge: Badge; earned: boolean; compact?: boolean }) {
  const m = useMessages().siraj.student;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="relative">
        <img
          src={`/badges/${badge}.webp`}
          alt=""
          className={`${compact ? "h-24 w-24" : "h-28 w-28"} object-contain ${
            earned ? "drop-shadow-[0_8px_10px_rgba(76,29,149,0.35)]" : "opacity-60 grayscale"
          }`}
        />
        {earned ? null : (
          <span className="absolute bottom-3 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-white shadow">
            <Lock className="h-4 w-4 text-gray-500" />
          </span>
        )}
      </span>
      <span className={`text-sm font-bold ${earned ? "text-indigo-950" : "text-gray-400"}`}>{m.badgeNames[badge]}</span>
    </div>
  );
}

function Box({ title, icon: Icon, footer, children }: { title: string; icon: typeof Home; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-violet-100 bg-white p-5 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
      <h3 className="flex items-center gap-2 text-xl font-extrabold text-indigo-950">
        <Icon className="h-6 w-6 text-violet-600" />
        {title}
      </h3>
      <div className="flex-1">{children}</div>
      {footer ? <div className="flex justify-center">{footer}</div> : null}
    </section>
  );
}

function Row({ icon: Icon, label, value }: { icon: typeof Home; label: string; value: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl bg-violet-50/60 px-3 py-2">
      <span className="flex items-center gap-2 font-semibold text-gray-700">
        <Icon className="h-4 w-4 text-violet-600" />
        {label}
      </span>
      <span className="text-lg font-extrabold text-indigo-950">{value}</span>
    </li>
  );
}

function More({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border-2 border-violet-200 px-5 py-1.5 text-sm font-bold text-violet-700 hover:bg-violet-50">
      {children}
    </button>
  );
}

function Arrow({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 rounded-full border border-violet-200 bg-white p-2 text-violet-600 shadow-sm hover:bg-violet-50">
      {children}
    </button>
  );
}

/** The top bar for a signed-in student (the owner's design): name and class, reading points, and the
 *  reader's rank with its progress. */
export function StudentTopBar({ student }: { student: StudentSession }) {
  return (
    <Suspense fallback={null}>
      <TopBar student={student} />
    </Suspense>
  );
}

function TopBar({ student }: { student: StudentSession }) {
  const m = useMessages().siraj.student;
  const data = useStudentData(student);
  const { data: klass } = useSuspenseQuery(studentClassQueryOptions(student.workspaceId));
  const rankName = m.rankNames[data.rank.rank - 1] ?? "";
  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-5">
      <div className="hidden items-center gap-3 md:flex" title={m.pointsRule}>
        <span className="flex flex-col items-start leading-tight">
          <span className="text-sm font-bold text-gray-800">{m.rankLabel}</span>
          <span className="mt-1 block h-2.5 w-36 overflow-hidden rounded-full bg-violet-100">
            <span className="block h-full rounded-full bg-gradient-to-l from-violet-700 to-indigo-500" style={{ width: `${data.rank.progress}%` }} />
          </span>
          <span className="mt-0.5 text-[11px] text-gray-500">{rankName}</span>
        </span>
        <span className="relative flex h-11 w-11 items-center justify-center">
          <Star className="absolute h-11 w-11 fill-amber-400 text-amber-500" />
          <span className="relative text-sm font-extrabold text-indigo-950">{data.rank.rank}</span>
        </span>
      </div>
      <span className="hidden h-8 w-px bg-gray-200 md:block" />
      <div className="flex items-center gap-2" title={m.points}>
        <span className="text-lg font-extrabold text-indigo-950 sm:text-xl">{data.points.toLocaleString("en")}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 shadow-inner">
          <Star className="h-5 w-5 fill-white text-white" />
        </span>
      </div>
      <span className="hidden h-8 w-px bg-gray-200 md:block" />
      <div className="flex min-w-0 items-center gap-2">
        <span className="hidden min-w-0 flex-col items-start leading-tight sm:flex">
          <span className="truncate text-base font-bold whitespace-nowrap text-gray-900">{student.displayName}</span>
          {klass ? <span className="text-xs text-gray-500">{klass.grade_label ? m.gradeLabel(klass.grade_label) : klass.name}</span> : null}
        </span>
        <span title={student.displayName} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 sm:h-11 sm:w-11 to-indigo-600 text-lg font-bold text-white shadow-md">
          {student.displayName.trim().charAt(0)}
        </span>
      </div>
    </div>
  );
}
