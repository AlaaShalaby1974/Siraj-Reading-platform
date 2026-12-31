/**
 * Siraj for staff. Who does what (owner decision, 27 Dec 2026):
 * - the platform administrator (the subscription's admin) uploads the school's Excel list and creates
 *   the students' accounts;
 * - the school's leadership and the teachers see the students' progress and the statistics;
 * - the class teacher assigns texts and follows who read them.
 * The database enforces each of these again; the interface only offers what the role may do.
 */
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
  BarChart3,
  KeyRound,
  BookOpen,
  BrainCircuit,
  FileText,
  Info,
  Layers,
  LineChart,
  Settings,
  Building2,
  CalendarDays,
  ClipboardCheck,
  Home,
  BookOpenCheck,
  CheckCircle2,
  Download,
  Printer,
  Upload,
  Users,
  Inbox,
  Megaphone,
  PenSquare,
  UserCog,
} from "lucide-react";
import { Fragment, Suspense, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  archiveAssignment,
  assignText,
  createStudentAccounts,
  deleteAssignment,
  resetStudentPassword,
} from "@/lib/actions";
import {
  classEventsQueryOptions,
  classFreeReadingQueryOptions,
  classesQueryOptions,
  rosterQueryOptions,
  sirajClassQueryOptions,
  sirajLibraryQueryOptions,
  studentAccountsQueryOptions,
  classReviewsQueryOptions,
} from "@/lib/data";
import type {
  ClassRoster,
  ClassSummary,
  Membership,
  SirajAssignment,
  SirajText,
  StudentCredential,
} from "@/lib/domain";
import type { ClassStats, ListPlan, ListProblem } from "@/lib/siraj";
import {
  classStats,
  classSummary,
  isOverdue,
  percentRead,
  planAccounts,
  progressOf,
  readStudentList,
  readingStatus,
  shelves,
  todayInDubai,
} from "@/lib/siraj";
import { useAction } from "@/lib/use-action";
import { useMessages } from "@/lib/messages";
import type { Period } from "@/lib/analytics";
import { byStudent, inRange, periodRange } from "@/lib/analytics";
import { AnalyticsView, OverviewTab, ReadingTab, StudentsTab } from "./Reports";
import { HomeView } from "./Home";
import { AcalaTab } from "./Acala";
import { StarPattern } from "@/components/Banner";
import type { ReportContext } from "./Reports";
import {
  Card,
  Modal,
  Pill,
  SectionTitle,
  Spinner,
  inputClass,
  primaryButton,
  quietButton,
} from "@/components/ui";
import { ask } from "@/components/ui";
import { AnswersModal } from "./Answers";
import { ContentPage, ReadingPage, SettingsPage } from "./Pages";
import { LibraryEditorPage } from "./Library";
import { AnnouncementsPage } from "./Announcements";
import { ErasureCard } from "./Erasure";
import { RequestsPage } from "./Requests";
import { TeamPage } from "./Team";
import { AboutContent } from "@/components/AboutContent";

type Role = "admin" | "school_lead" | "teacher";

function roleOf(membership: Membership): Role {
  if (membership.isAdmin) return "admin";
  return membership.schoolRoles.some((row) => row.role === "school_lead") ? "school_lead" : "teacher";
}

export function StaffApp({
  userId,
  fullName,
  memberships,
  isEditor = false,
}: {
  userId: string;
  fullName: string;
  memberships: Membership[];
  isEditor?: boolean;
}) {
  const m = useMessages().staff;
  const [workspaceId, setWorkspaceId] = useState(memberships[0]?.workspaceId ?? "");
  const membership = memberships.find((item) => item.workspaceId === workspaceId);

  if (!membership) {
    return (
      <Card>
        <p className="text-gray-700">{m.noWorkspace}</p>
      </Card>
    );
  }
  return (
    <Suspense fallback={<Spinner />}>
      <Shell
        key={workspaceId}
        userId={userId}
        fullName={fullName}
        membership={membership}
        memberships={memberships}
        onWorkspace={setWorkspaceId}
        isEditor={isEditor}
      />
    </Suspense>
  );
}

type View =
  | "home"
  | "reading"
  | "assignments"
  | "announcements"
  | "analytics"
  | "students"
  | "reports"
  | "content"
  | "library"
  | "requests"
  | "team"
  | "acala"
  | "settings"
  | "about";

/** The side menu, in groups: the class (its work), the library, the platform, the account. */
type NavGroup = "class" | "library" | "platform" | "account" | null;
const NAV: { view: View; icon: typeof Users; group: NavGroup }[] = [
  { view: "home", icon: Home, group: null },
  { view: "assignments", icon: ClipboardCheck, group: "class" },
  { view: "announcements", icon: Megaphone, group: "class" },
  { view: "students", icon: Users, group: "class" },
  { view: "analytics", icon: LineChart, group: "class" },
  { view: "reports", icon: FileText, group: "class" },
  { view: "acala", icon: BrainCircuit, group: "class" },
  { view: "reading", icon: BookOpen, group: "library" },
  { view: "content", icon: Layers, group: "library" },
  { view: "library", icon: PenSquare, group: "library" },
  { view: "requests", icon: Inbox, group: "platform" },
  { view: "team", icon: UserCog, group: "platform" },
  { view: "settings", icon: Settings, group: "account" },
  { view: "about", icon: Info, group: "account" },
];
/** Pages that show the whole library or the platform, not one class. */
const CLASSLESS: readonly View[] = ["reading", "content", "about", "library", "requests", "team"];

function Shell({
  userId,
  fullName,
  membership,
  memberships,
  onWorkspace,
  isEditor,
}: {
  userId: string;
  fullName: string;
  membership: Membership;
  memberships: Membership[];
  onWorkspace: (id: string) => void;
  isEditor: boolean;
}) {
  const all = useMessages();
  const m = all.staff;
  const sh = all.shell;
  const role = roleOf(membership);
  const [view, setView] = useState<View>("home");
  const [period, setPeriod] = useState<Period>("30");
  const { data: classes } = useSuspenseQuery(classesQueryOptions(membership.workspaceId, userId));
  const [classId, setClassId] = useState<string | null>(
    () => (classes.find((klass) => klass.teaches) ?? classes[0])?.id ?? null,
  );
  const klass = classes.find((item) => item.id === classId) ?? null;
  // the team tab for the platform administrator, library editing for the platform editor only
  const views = NAV.filter(
    (item) => (item.view !== "team" || role === "admin") && (item.view !== "library" || isEditor) && (item.view !== "requests" || isEditor),
  );
  const page = sh.pages[view];
  const PageIcon = NAV.find((item) => item.view === view)?.icon ?? BarChart3;
  const select = "w-full appearance-none bg-transparent text-sm font-semibold text-gray-800 outline-none";

  return (
    <div className="flex flex-col gap-6 lg:flex-row-reverse lg:items-start">
      <div className="min-w-0 flex-1 space-y-6">
        <section className="relative overflow-hidden rounded-3xl border border-violet-100 bg-violet-50 shadow-[0_8px_30px_rgba(76,29,149,0.12)] lg:h-[172px]">
          <picture>
            {/* laptops: the same scene with fewer towers, so the dome stays clear of the title */}
            <source media="(min-width: 1024px) and (max-width: 1599px)" srcSet="/header-banner-laptop.webp" />
            <img src="/header-banner.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-right lg:object-left" />
          </picture>
          <div className="relative ms-0 flex min-h-[200px] flex-col justify-center gap-1.5 px-8 pb-8 pt-4 lg:justify-start lg:pb-0 lg:pt-4 lg:h-full lg:min-h-0 lg:w-fit lg:pe-28 lg:[text-shadow:0_0_10px_rgba(255,255,255,1),0_0_18px_rgba(255,255,255,0.9),0_0_3px_rgba(255,255,255,1)]">
            <p className="flex items-center gap-2 text-base font-semibold text-gray-700">
              {view === "home" ? null : m.hello(fullName)}
              <span className="rounded-full bg-gradient-to-l from-amber-600 to-amber-500 px-3 py-0.5 text-sm font-bold text-white shadow-sm">{m.roles[role]}</span>
            </p>
            <h1 className="flex items-center gap-3 whitespace-nowrap text-3xl font-extrabold text-indigo-950 lg:text-2xl min-[1340px]:text-4xl">
              <PageIcon className="h-9 w-9 text-violet-600" />
              {view === "home" ? all.dash.welcomeName(fullName.trim().replace(/^[\u064B-\u0652]+/, "").split(/\s+/)[0] ?? fullName) : page.title}
            </h1>
            <p className="whitespace-nowrap text-lg text-gray-600 lg:text-base min-[1340px]:text-lg">{page.subtitle(klass?.name ?? "—")}</p>
          </div>
        </section>

        {CLASSLESS.includes(view) ? null : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 print:hidden">
          {memberships.length > 1 ? (
            <Filter icon={Building2} label={sh.filters.workspace}>
              <select className={select} value={membership.workspaceId} onChange={(event) => onWorkspace(event.target.value)}>
                {memberships.map((item) => (
                  <option key={item.workspaceId} value={item.workspaceId}>
                    {item.workspaceName}
                  </option>
                ))}
              </select>
            </Filter>
          ) : null}
          <Filter icon={Users} label={sh.filters.klass}>
            <select className={select} value={classId ?? ""} onChange={(event) => setClassId(event.target.value)}>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                  {item.schoolName ? ` — ${item.schoolName}` : ""}
                </option>
              ))}
            </select>
          </Filter>
          <Filter icon={CalendarDays} label={sh.filters.period}>
            <select className={select} value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              {(["7", "30", "90", "all"] as const).map((key) => (
                <option key={key} value={key}>
                  {m.reports.periods[key]}
                </option>
              ))}
            </select>
          </Filter>
        </div>
        )}

        {view === "reading" ? (
          <Suspense fallback={<Spinner />}>
            <ReadingPage />
          </Suspense>
        ) : view === "content" ? (
          <Suspense fallback={<Spinner />}>
            <ContentPage canEdit={isEditor} />
          </Suspense>
        ) : view === "library" && isEditor ? (
          <LibraryEditorPage />
        ) : view === "requests" && isEditor ? (
          <Suspense fallback={<Spinner />}>
            <RequestsPage />
          </Suspense>
        ) : view === "team" && role === "admin" ? (
          <Suspense fallback={<Spinner />}>
            <TeamPage membership={membership} userId={userId} />
          </Suspense>
        ) : view === "about" ? (
          <AboutContent />
        ) : view === "settings" && !klass ? (
          <SettingsPage fullName={fullName} roleLabel={m.roles[role]} membership={membership} accounts={null} />
        ) : klass ? (
          <Suspense fallback={<Spinner />}>
            <ClassWorkspace
              key={klass.id}
              klass={klass}
              role={role}
              userId={userId}
              view={view}
              onOpen={(target) => setView(target)}
              period={period}
              settings={(accounts) => (
                <SettingsPage fullName={fullName} roleLabel={m.roles[role]} membership={membership} accounts={accounts} />
              )}
            />
          </Suspense>
        ) : (
          <Card className="text-center text-gray-600">{m.noClasses}</Card>
        )}
      </div>

      <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-[#1e1b4b] via-[#2e1065] to-[#4c1d95] p-3 text-white shadow-xl lg:sticky lg:top-24 lg:h-[calc(100vh-7.5rem)] lg:w-64 lg:rounded-s-none lg:rounded-e-3xl print:hidden">
        <nav className="flex gap-1 overflow-x-auto lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-0.5 lg:overflow-x-visible lg:overflow-y-auto lg:pe-1 [scrollbar-width:thin]">
          {views.map(({ view: key, icon: Icon, group }, i) => (
            <Fragment key={key}>
              {group && views[i - 1]?.group !== group ? (
                <p className="hidden px-4 pt-3 pb-1 text-[11px] font-bold tracking-wide text-indigo-300/80 lg:block">{sh.navGroups[group]}</p>
              ) : null}
              <button
                type="button"
                onClick={() => setView(key)}
                aria-current={view === key ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-start text-sm font-semibold transition-all ${
                  view === key
                    ? key === "acala"
                      ? "bg-gradient-to-l from-violet-500 to-fuchsia-500 shadow-lg"
                      : "bg-gradient-to-l from-violet-600 to-indigo-500 text-white shadow-lg ring-1 ring-white/20"
                    : "text-indigo-100 hover:bg-white/10"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="flex flex-col">
                  {sh.nav[key]}
                  {key === "acala" ? <span className="text-[11px] font-normal opacity-80">{sh.nav.acalaNote}</span> : null}
                </span>
              </button>
            </Fragment>
          ))}
        </nav>
        <div className="relative mt-2 hidden h-28 shrink-0 overflow-hidden rounded-2xl lg:block [@media(max-height:820px)]:hidden">
          <StarPattern className="absolute inset-0 h-full w-full" color="#ffffff" opacity={0.16} />
          <img src="/lantern.png" alt="" className="absolute bottom-2 left-1/2 h-20 w-16 -translate-x-1/2 object-contain opacity-80" />
        </div>
      </aside>
    </div>
  );
}

function Filter({ icon: Icon, label, children }: { icon: typeof Users; label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-2.5 shadow-sm">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] text-gray-400">{label}</span>
        {children}
      </span>
    </label>
  );
}

function ClassWorkspace({
  klass,
  role,
  userId,
  view,
  onOpen,
  period,
  settings,
}: {
  klass: ClassSummary;
  role: Role;
  userId: string;
  view: View;
  onOpen: (view: View) => void;
  period: Period;
  settings: (accounts: ReactNode) => ReactNode;
}) {
  const all = useMessages();
  const m = all.staff;
  const r = m.reports;
  const [tab, setTab] = useState<"overview" | "reading">("reading");
  const { data: roster } = useSuspenseQuery(rosterQueryOptions(klass));
  const ids = roster.students.map((student) => student.id);
  const { data: assignments } = useSuspenseQuery(sirajClassQueryOptions(klass.workspaceId, klass.id));
  const { data: accounts } = useSuspenseQuery(studentAccountsQueryOptions(klass.workspaceId, ids));
  const { data: free } = useSuspenseQuery(classFreeReadingQueryOptions(klass.workspaceId, ids));
  const { data: events } = useSuspenseQuery(classEventsQueryOptions(klass.workspaceId, ids));
  const { data: library } = useSuspenseQuery(sirajLibraryQueryOptions);
  const { data: reviews } = useSuspenseQuery(
    classReviewsQueryOptions(klass.workspaceId, assignments.map((item) => ({ id: item.id, textId: item.text.id }))),
  );
  const teaches = roster.teachers.includes(userId);

  const today = todayInDubai();
  const first = events.reduce<string | null>((min, event) => (min === null || event.readOn < min ? event.readOn : min), null);
  const range = periodRange(period, today, first);
  const ctx: ReportContext = {
    roster,
    accounts,
    assignments,
    free,
    events,
    stats: classStats(ids, assignments, accounts, free),
    range,
    library,
    reviews,
  };

  const exportExcel = async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const now = inRange(events, range.from, range.to);
    const live = assignments.filter((item) => item.archivedAt === null);
    const activity = byStudent(now, ids);
    const bold = (value: string) => ({ value, fontWeight: "bold" as const });
    const rows = roster.students.map((student) => {
      const account = accounts.find((row) => row.studentId === student.id);
      const act = activity.find((row) => row.studentId === student.id);
      const mine = free.filter((row) => row.progress.studentId === student.id);
      return [
        { value: student.displayName },
        { value: !account ? m.progress.noAccount : account.mustChangePassword ? m.progress.waiting : m.progress.active },
        { value: act?.pages ?? 0 },
        { value: act?.days ?? 0 },
        { value: m.progress.outOf(live.filter((item) => readingStatus(progressOf(item, student.id)) === "completed").length, live.length) },
        { value: mine.filter((row) => row.progress.completedAt).length },
        { value: act?.lastDay ?? "" },
      ];
    });
    await writeXlsxFile([r.excel.columns.map(bold), ...rows], {
      rightToLeft: true,
      columns: [{ width: 28 }, { width: 14 }, { width: 18 }, { width: 14 }, { width: 18 }, { width: 22 }, { width: 14 }],
    }).toFile(`${r.excel.file(klass.name)} - ${r.periods[period]}.xlsx`);
  };

  const exportBar = (
    <div className="flex flex-wrap justify-end gap-2 print:hidden">
      <button type="button" className={quietButton} onClick={() => void exportExcel()}>
        <Download className="me-1 inline h-4 w-4" />
        {r.exportExcel}
      </button>
      <button type="button" className={quietButton} onClick={() => window.print()}>
        <Printer className="me-1 inline h-4 w-4" />
        {r.exportPdf}
      </button>
    </div>
  );

  if (view === "home")
    return <HomeView ctx={ctx} workspaceId={klass.workspaceId} onOpen={onOpen} onExport={() => void exportExcel()} />;
  if (view === "announcements")
    return (
      <AnnouncementsPage
        klass={klass}
        canSchool={role === "admin" || role === "school_lead"}
        canClass={teaches || role === "admin" || role === "school_lead"}
      />
    );
  if (view === "students")
    return (
      <div className="space-y-4">
        {exportBar}
        <StudentsTab
          ctx={ctx}
          table={<ProgressTab roster={roster} assignments={assignments} accounts={accounts} canReset={role === "admin" || teaches} />}
        />
      </div>
    );
  if (view === "assignments")
    return <AssignmentsTab roster={roster} assignments={assignments} teaches={teaches} userId={userId} />;
  if (view === "reports") {
    const p = all.pages.reports;
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:hidden">
          <Card className="space-y-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Download className="h-5 w-5 text-violet-600" />
              {p.classTitle}
            </h3>
            <p className="text-sm text-gray-600">{p.classNote}</p>
            <button type="button" className={primaryButton} onClick={() => void exportExcel()}>
              {p.download}
            </button>
          </Card>
          <Card className="space-y-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Printer className="h-5 w-5 text-violet-600" />
              {p.printTitle}
            </h3>
            <p className="text-sm text-gray-600">{p.printNote}</p>
            <button type="button" className={primaryButton} onClick={() => window.print()}>
              {p.print}
            </button>
          </Card>
        </div>
        <OverviewTab ctx={ctx} />
      </div>
    );
  }
  if (view === "settings")
    return (
      <>
        {settings(
          role === "admin" || role === "school_lead" ? (
            <div className="space-y-6">
              {role === "admin" ? <AccountsTab roster={roster} accounts={accounts} /> : null}
              <ErasureCard roster={roster} userId={userId} />
            </div>
          ) : null,
        )}
      </>
    );
  if (view === "analytics")
    return (
      <div className="space-y-6">
        <div className="print:hidden">{exportBar}</div>
        <AnalyticsView ctx={ctx} />
        <div className="space-y-4">
          <div className="flex gap-2 print:hidden" role="tablist">
            {(["reading", "overview"] as const).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${
                  tab === key ? "bg-gradient-to-l from-violet-600 to-indigo-500 text-white shadow-md" : "border-2 border-gray-200 bg-white text-gray-700 hover:border-violet-300"
                }`}
              >
                {r.tabs[key]}
              </button>
            ))}
          </div>
          {tab === "overview" ? <OverviewTab ctx={ctx} /> : <ReadingTab ctx={ctx} />}
        </div>
      </div>
    );
  if (view === "acala") return <AcalaTab ctx={ctx} />;
  return null;
}

/* ---------- Progress ---------- */

function ProgressTab({
  roster,
  assignments,
  accounts,
  canReset,
}: {
  roster: ClassRoster;
  assignments: SirajAssignment[];
  accounts: { studentId: string; mustChangePassword: boolean; disabledAt: string | null }[];
  canReset: boolean;
}) {
  const m = useMessages().staff.progress;
  const ids = roster.students.map((student) => student.id);
  const { data: free } = useQuery(classFreeReadingQueryOptions(roster.klass.workspaceId, ids));
  const [issued, setIssued] = useState<StudentCredential[] | null>(null);
  const reset = useAction(resetStudentPassword, { onSuccess: (result) => setIssued(result.accounts) });
  const live = assignments.filter((item) => item.archivedAt === null);

  if (roster.students.length === 0) return <Card className="text-center text-gray-600">{m.empty}</Card>;

  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-gradient-to-l from-orange-50 to-blue-50 text-gray-600">
          <tr>
            {[m.student, m.account, m.assigned, m.free, m.pages, m.last, ""].map((title, index) => (
              <th key={index} className="px-4 py-3 text-start font-semibold">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {roster.students.map((student) => {
            const account = accounts.find((row) => row.studentId === student.id);
            const assigned = live.map((item) => progressOf(item, student.id));
            const mine = (free ?? []).filter((row) => row.progress.studentId === student.id);
            const all = [...assigned.flatMap((p) => (p ? [p] : [])), ...mine.map((row) => row.progress)];
            const last = all.map((p) => p.lastReadAt).sort().at(-1);
            return (
              <tr key={student.id} className="hover:bg-orange-50/40">
                <td className="px-4 py-3 font-medium">{student.displayName}</td>
                <td className="px-4 py-3">
                  {!account ? (
                    <Pill tone="gray">{m.noAccount}</Pill>
                  ) : account.mustChangePassword ? (
                    <Pill tone="orange">{m.waiting}</Pill>
                  ) : (
                    <Pill tone="green">{m.active}</Pill>
                  )}
                </td>
                <td className="px-4 py-3">
                  {live.length === 0
                    ? m.none
                    : m.outOf(assigned.filter((p) => readingStatus(p) === "completed").length, live.length)}
                </td>
                <td className="px-4 py-3">
                  {m.freeCount(mine.filter((row) => row.progress.completedAt).length, mine.length)}
                </td>
                <td className="px-4 py-3">{all.reduce((sum, p) => sum + p.furthestPage, 0)}</td>
                <td className="px-4 py-3 text-gray-500">{last ? last.slice(0, 10) : m.none}</td>
                <td className="px-4 py-3 text-end">
                  {canReset && account ? (
                    <button
                      type="button"
                      className={quietButton}
                      disabled={reset.isPending}
                      onClick={() => {
                        void ask(m.resetConfirm(student.displayName)).then((ok) => { if (ok) reset.mutate({ studentId: student.id }); });
                      }}
                    >
                      <KeyRound className="ms-0 me-1 inline h-4 w-4" />
                      {m.reset}
                    </button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {issued ? <CredentialsModal credentials={issued} onClose={() => setIssued(null)} /> : null}
    </Card>
  );
}

/* ---------- Assignments ---------- */

function AssignmentsTab({
  roster,
  assignments,
  teaches,
  userId,
}: {
  roster: ClassRoster;
  assignments: SirajAssignment[];
  teaches: boolean;
  userId: string;
}) {
  const all = useMessages();
  const m = all.siraj.assignments;
  const s = all.staff.assign;
  const [assigning, setAssigning] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [answersOf, setAnswersOf] = useState<SirajAssignment | null>(null);
  const ids = roster.students.map((student) => student.id);
  const today = todayInDubai();
  const key = [["siraj-class", roster.klass.workspaceId, roster.klass.id]] as const;
  const archive = useAction(archiveAssignment, { invalidate: key });
  const remove = useAction(deleteAssignment, { invalidate: key });

  return (
    <section className="space-y-4">
      {teaches ? (
        <div className="flex justify-end">
          <button type="button" className={primaryButton} onClick={() => setAssigning(true)}>
            <BookOpenCheck className="me-2 inline h-5 w-5" />
            {s.new}
          </button>
        </div>
      ) : (
        <p className="rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">{s.onlyTeacher}</p>
      )}
      {assignments.length === 0 ? (
        <Card className="text-center text-gray-600">{m.empty}</Card>
      ) : (
        assignments.map((assignment) => {
          const summary = classSummary(assignment, ids);
          const percent = summary.total === 0 ? 0 : Math.round((summary.completed / summary.total) * 100);
          const started = assignment.progress.length > 0;
          return (
            <Card key={assignment.id} className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">{assignment.text.title}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    <Pill>{all.siraj.genre[assignment.text.genre]}</Pill>
                    {assignment.dueOn ? (
                      <Pill tone={isOverdue(assignment.dueOn, today) && assignment.archivedAt === null ? "red" : "orange"}>
                        {m.due(assignment.dueOn)}
                      </Pill>
                    ) : null}
                    {assignment.archivedAt ? <Pill tone="gray">{m.archived}</Pill> : null}
                    <Pill tone="green">{m.summary(summary.completed, summary.reading, summary.total)}</Pill>
                  </div>
                  {assignment.note ? <p className="text-sm text-gray-600">{assignment.note}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {summary.completed > 0 ? (
                    <button
                      type="button"
                      className={`${quietButton} border-violet-200 text-violet-700`}
                      onClick={() => setAnswersOf(assignment)}
                    >
                      {all.siraj.questions.answers}
                    </button>
                  ) : null}
                  <button type="button" className={quietButton} onClick={() => setOpenId(openId === assignment.id ? null : assignment.id)}>
                    {openId === assignment.id ? m.hideProgress : m.showProgress}
                  </button>
                  {teaches && assignment.archivedAt === null && started ? (
                    <button
                      type="button"
                      className={quietButton}
                      disabled={archive.isPending}
                      onClick={() => void ask(m.archiveConfirm).then((ok) => ok && archive.mutate({ assignmentId: assignment.id }))}
                    >
                      {m.archive}
                    </button>
                  ) : null}
                  {teaches && !started ? (
                    <button
                      type="button"
                      className={`${quietButton} hover:border-red-300 hover:text-red-700`}
                      disabled={remove.isPending}
                      onClick={() => void ask(m.deleteConfirm).then((ok) => ok && remove.mutate({ assignmentId: assignment.id }))}
                    >
                      {m.delete}
                    </button>
                  ) : null}
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div className="h-full bg-gradient-to-l from-orange-500 to-blue-500" style={{ width: `${percent}%` }} />
              </div>
              {openId === assignment.id ? (
                <table className="w-full text-sm">
                  <thead className="text-gray-500">
                    <tr>
                      <th className="py-2 text-start font-medium">{m.student}</th>
                      <th className="py-2 text-start font-medium">{m.status}</th>
                      <th className="py-2 text-start font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {roster.students.map((student) => {
                      const progress = progressOf(assignment, student.id);
                      const status = readingStatus(progress);
                      return (
                        <tr key={student.id}>
                          <td className="py-2">{student.displayName}</td>
                          <td className="py-2">
                            <Pill tone={status === "completed" ? "green" : status === "reading" ? "orange" : "gray"}>
                              {m.statusLabel[status]}
                            </Pill>
                          </td>
                          <td className="py-2">{progress ? `${percentRead(progress, assignment.text.pageCount)}%` : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : null}
            </Card>
          );
        })
      )}
      {answersOf ? (
        <Suspense fallback={null}>
          <AnswersModal assignment={answersOf} roster={roster} teaches={teaches} onClose={() => setAnswersOf(null)} />
        </Suspense>
      ) : null}
      {assigning ? (
        <Suspense fallback={null}>
          <AssignModal roster={roster} userId={userId} onClose={() => setAssigning(false)} />
        </Suspense>
      ) : null}
    </section>
  );
}

function AssignModal({ roster, userId, onClose }: { roster: ClassRoster; userId: string; onClose: () => void }) {
  const all = useMessages();
  const m = all.siraj.assignDialog;
  const s = all.staff.assign;
  const { data: library } = useSuspenseQuery(sirajLibraryQueryOptions);
  const { data: classes } = useSuspenseQuery(classesQueryOptions(roster.klass.workspaceId, userId));
  // A teacher with several classes chooses which one gets the reading; the class open on the page comes first.
  const mine = classes.filter((item) => item.teaches);
  const choices = mine.some((item) => item.id === roster.klass.id) || mine.length === 0 ? (mine.length ? mine : [roster.klass]) : [roster.klass, ...mine];
  const [classId, setClassId] = useState(roster.klass.id);
  const target = choices.find((item) => item.id === classId) ?? roster.klass;
  const classLabel = (item: ClassSummary) => `${item.name}${item.schoolName ? ` — ${item.schoolName}` : ""}`;
  const [text, setText] = useState<SirajText | null>(null);
  const [dueOn, setDueOn] = useState("");
  const [note, setNote] = useState("");
  const assign = useAction(assignText, {
    invalidate: [["siraj-class", roster.klass.workspaceId]],
    onSuccess: onClose,
  });

  return (
    <Modal
      title={text ? m.title(text.title) : s.pick}
      onClose={onClose}
      wide
      footer={
        <>
          <button type="button" className={quietButton} onClick={onClose}>
            {s.cancel}
          </button>
          <button
            type="button"
            className={primaryButton}
            disabled={!text || assign.isPending}
            onClick={() =>
              text &&
              assign.mutate({
                workspaceId: target.workspaceId,
                classId: target.id,
                textId: text.id,
                userId,
                dueOn,
                note,
              })
            }
          >
            {s.submit}
          </button>
        </>
      }
    >
      <label className="block space-y-1 rounded-2xl border-2 border-violet-100 bg-violet-50 p-3">
        <span className="text-sm font-bold text-violet-900">{s.classLabel}</span>
        {choices.length > 1 ? (
          <select className={inputClass} value={target.id} onChange={(event) => setClassId(event.target.value)}>
            {choices.map((item) => (
              <option key={item.id} value={item.id}>
                {classLabel(item)}
              </option>
            ))}
          </select>
        ) : (
          <p className="font-semibold text-gray-900">{classLabel(target)}</p>
        )}
      </label>
      {shelves(library).map((shelf) => (
        <div key={shelf.genre} className="space-y-2">
          <h4 className="font-bold text-gray-700">{all.siraj.shelf[shelf.genre]}</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {shelf.texts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setText(item)}
                className={`rounded-xl border-2 p-3 text-start transition-all ${
                  text?.id === item.id ? "border-orange-500 bg-orange-50" : "border-gray-100 hover:border-orange-200"
                }`}
              >
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-gray-500">
                  {all.siraj.stage[item.stage]} · {all.siraj.pages(item.pageCount)}
                </p>
              </button>
            ))}
          </div>
        </div>
      ))}
      <label className="block space-y-1">
        <span className="text-sm font-medium text-gray-700">{m.dueOn}</span>
        <input type="date" className={inputClass} value={dueOn} onChange={(event) => setDueOn(event.target.value)} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-gray-700">{m.note}</span>
        <textarea className={inputClass} rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
    </Modal>
  );
}

/* ---------- Accounts (platform administrator) ---------- */

function AccountsTab({
  roster,
  accounts,
}: {
  roster: ClassRoster;
  accounts: { studentId: string }[];
}) {
  const all = useMessages();
  const m = all.siraj.upload;
  const [fileName, setFileName] = useState("");
  const [problem, setProblem] = useState<ListProblem | "unreadable" | null>(null);
  const [plan, setPlan] = useState<ListPlan | null>(null);
  const [issued, setIssued] = useState<StudentCredential[] | null>(null);
  const [failures, setFailures] = useState<{ studentId: string; code: string }[]>([]);
  const hasAccount = (id: string) => accounts.some((row) => row.studentId === id);
  const create = useAction(createStudentAccounts, {
    invalidate: [["student-accounts", roster.klass.workspaceId]],
    onSuccess: (result) => {
      setPlan(null);
      setFileName("");
      setFailures(result.failures);
      if (result.accounts.length > 0) setIssued(result.accounts);
    },
  });

  const downloadTemplate = async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const header = [
      { value: m.columnNumber, fontWeight: "bold" as const },
      { value: m.columnName, fontWeight: "bold" as const },
    ];
    const rows = roster.students.map((student) => [{ value: student.externalRef ?? "" }, { value: student.displayName }]);
    await writeXlsxFile([header, ...rows], { rightToLeft: true, columns: [{ width: 18 }, { width: 36 }] }).toFile(
      `${m.templateFile} - ${roster.klass.name}.xlsx`,
    );
  };

  const read = async (file: File) => {
    setFileName(file.name);
    setPlan(null);
    setProblem(null);
    try {
      const { readSheet } = await import("read-excel-file/browser");
      const list = readStudentList(await readSheet(file));
      if (typeof list === "string") setProblem(list);
      else setPlan(planAccounts(list, roster.students, hasAccount));
    } catch {
      setProblem("unreadable");
    }
  };

  const nameOf = (id: string) => roster.students.find((student) => student.id === id)?.displayName ?? id;

  return (
    <Card className="space-y-5">
      <div>
        <h3 className="text-2xl font-bold">{m.title}</h3>
        <p className="mt-1 text-gray-600">{m.description}</p>
      </div>
      <ol className="list-decimal space-y-1 ps-5 text-gray-700">
        <li>{m.step1}</li>
        <li>{m.step2}</li>
        <li>{m.step3}</li>
      </ol>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={quietButton} onClick={() => void downloadTemplate()}>
          <Download className="me-1 inline h-4 w-4" />
          {m.template}
        </button>
        <label className={`${quietButton} cursor-pointer`}>
          <Upload className="me-1 inline h-4 w-4" />
          {m.choose}
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void read(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {fileName ? <p className="text-sm text-gray-500">{m.file(fileName)}</p> : null}
      {problem ? <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{m.problem[problem]}</p> : null}
      {plan ? (
        <div className="space-y-3">
          <p className="font-semibold">{m.ready(plan.create.length)}</p>
          {plan.create.length > 0 ? (
            <ul className="max-h-56 overflow-y-auto rounded-xl border-2 border-gray-100 p-3 text-sm">
              {plan.create.map((item) => (
                <li key={item.studentId} className="flex justify-between gap-2 py-1">
                  <span>{item.displayName}</span>
                  <span className="font-mono" dir="ltr">
                    {item.studentNumber}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {plan.skipped.length > 0 ? (
            <div className="text-sm">
              <p className="font-medium text-red-700">{m.skipped(plan.skipped.length)}</p>
              <ul className="max-h-40 overflow-y-auto text-gray-600">
                {plan.skipped.map((item) => (
                  <li key={item.line}>
                    {m.line(item.line)} {item.name || "—"}: {m.issue[item.issue]}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {plan.missing.length > 0 ? <p className="text-sm text-gray-500">{m.missing(plan.missing.join("، "))}</p> : null}
          <button
            type="button"
            className={primaryButton}
            disabled={plan.create.length === 0 || create.isPending}
            onClick={() =>
              create.mutate({
                items: plan.create.map(({ studentId, studentNumber }) => ({ studentId, studentNumber })),
              })
            }
          >
            {m.submit(plan.create.length)}
          </button>
        </div>
      ) : null}
      {failures.length > 0 ? (
        <ul className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {failures.map((item) => (
            <li key={item.studentId}>
              {nameOf(item.studentId)}: {(all.siraj.accounts.failure as Record<string, string>)[item.code] ?? item.code}
            </li>
          ))}
        </ul>
      ) : null}
      {issued ? <CredentialsModal credentials={issued} onClose={() => setIssued(null)} /> : null}
    </Card>
  );
}

function CredentialsModal({ credentials, onClose }: { credentials: StudentCredential[]; onClose: () => void }) {
  const c = useMessages().siraj.credentials;
  const printArea = useRef<HTMLDivElement>(null);

  const print = () => {
    const html = printArea.current?.innerHTML ?? "";
    const frame = window.open("", "_blank", "width=800,height=900");
    if (!frame) return;
    frame.document.write(
      `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${c.title}</title>` +
        `<style>body{font-family:Tajawal,Arial,sans-serif;margin:16px}.card{border:1px dashed #555;border-radius:10px;` +
        `padding:12px 16px;margin:0 0 12px;break-inside:avoid}.card h3{margin:0 0 6px;font-size:16px}` +
        `.card p{margin:4px 0;font-size:14px}.ltr{direction:ltr;unicode-bidi:embed;font-family:monospace;font-size:15px}</style>` +
        `</head><body>${html}</body></html>`,
    );
    frame.document.close();
    frame.focus();
    frame.print();
  };

  const download = async () => {
    const { default: writeXlsxFile } = await import("write-excel-file/browser");
    const bold = (value: string) => ({ value, fontWeight: "bold" as const });
    await writeXlsxFile(
      [
        [bold(c.name), bold(c.username), bold(c.password)],
        ...credentials.map((item) => [{ value: item.displayName }, { value: item.username }, { value: item.password }]),
      ],
      { rightToLeft: true, columns: [{ width: 34 }, { width: 22 }, { width: 22 }] },
    ).toFile(`${c.file}.xlsx`);
  };

  return (
    <Modal
      title={c.title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={quietButton} onClick={() => void download()}>
            <Download className="me-1 inline h-4 w-4" />
            {c.download}
          </button>
          <button type="button" className={quietButton} onClick={print}>
            <Printer className="me-1 inline h-4 w-4" />
            {c.print}
          </button>
          <button type="button" className={primaryButton} onClick={onClose}>
            <CheckCircle2 className="me-1 inline h-4 w-4" />
            {c.close}
          </button>
        </>
      }
    >
      <p className="text-sm text-gray-600">{c.description}</p>
      <div ref={printArea} className="space-y-2">
        {credentials.map((item) => (
          <div key={item.studentId} className="card rounded-xl border-2 border-dashed border-orange-200 p-3 text-sm">
            <h3 className="font-bold">
              {c.cardTitle} — {item.displayName}
            </h3>
            <p>
              {c.username}:{" "}
              <span className="ltr font-mono" dir="ltr">
                {item.username}
              </span>
            </p>
            <p>
              {c.password}:{" "}
              <span className="ltr font-mono" dir="ltr">
                {item.password}
              </span>
            </p>
            <p className="text-xs text-gray-500">{c.firstSignIn}</p>
          </div>
        ))}
      </div>
    </Modal>
  );
}

