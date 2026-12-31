/**
 * Siraj for students: sign-in pieces, «تكليفاتي», the library on shelves, the reader and the questions.
 * The student's pages and menu live in StudentShell.tsx.
 */
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { StudentShell } from "./StudentShell";
import {
  BookMarked,
  BookOpen,
  FileText,
  Feather,
  Lightbulb,
  List,
  Maximize2,
  Palette,
  Square,
  Volume2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { changeStaffPassword,
  changeStudentPassword, saveAnswers, saveFreeReading, saveReading } from "@/lib/actions";
import {
  answerSheetQueryOptions,
  studentHomeQueryOptions,
  studentLibraryQueryOptions,
  textPagesQueryOptions,
  textWordsQueryOptions,
} from "@/lib/data";
import type { SirajAssignment, SirajGenre, SirajProgress, SirajText, SirajTheme, StudentSession } from "@/lib/domain";
import {
  chapterAt,
  isOverdue,
  markWords,
  openingPage,
  passwordProblem,
  percentRead,
  progressOf,
  readingStatus,
  shelves,
  themesOf,
  todayInDubai,
} from "@/lib/siraj";
import { useAction } from "@/lib/use-action";
import { useMessages } from "@/lib/messages";
import { Card, Modal, SectionTitle, gradientText, inputClass, primaryButton as primary, continueButton as cont, quietButton } from "@/components/ui";
import { LevelBadge } from "@/components/Level";
import { Logo } from "@/components/Logo";

/* ---------- Look ---------- */

const COVER: Record<SirajGenre, { tint: string; icon: typeof BookOpen }> = {
  story: { tint: "from-orange-400 to-orange-600", icon: BookOpen },
  informational: { tint: "from-sky-400 to-blue-600", icon: Lightbulb },
  poem: { tint: "from-violet-400 to-purple-600", icon: Feather },
  book: { tint: "from-emerald-400 to-green-600", icon: BookMarked },
  other: { tint: "from-slate-400 to-slate-600", icon: FileText },
};

const primaryButton = `w-full ${primary}`;
const continueButton = `w-full ${cont}`;

function SirajLantern({ className = "h-14 w-11" }: { className?: string }) {
  return <Logo className={className} />;
}

/* ---------- Frame ---------- */

export function StudentApp({ userId, student }: { userId: string; student: StudentSession | null }) {
  const m = useMessages().siraj.student;
  if (!student) {
    return (
      <Card>
        <p className="text-gray-700">{m.noAccount}</p>
      </Card>
    );
  }
  if (student.mustChangePassword) return <FirstPassword userId={userId} />;
  return (
    <StudentShell student={student} />
  );
}

/* ---------- First sign-in ---------- */

/** The first sign-in with a temporary password: a student's, or a staff member's made by the administrator. */
export function FirstPassword({ userId, staff = false }: { userId: string; staff?: boolean }) {
  const m = useMessages().siraj.student.password;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const save = useAction(staff ? changeStaffPassword : changeStudentPassword, { invalidate: [["session"]] });
  const problem = passwordProblem(password, confirm);
  const input =
    "w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-start outline-none transition-all focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="mb-8 text-center">
        <SirajLantern className="mx-auto mb-4 h-24 w-20" />
        <h1 className="mb-2 text-3xl font-bold">{m.title}</h1>
        <p className="text-gray-600">{m.intro}</p>
      </div>
      <Card>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setTouched(true);
            if (!problem) save.mutate({ userId, password });
          }}
        >
          <label className="block space-y-2">
            <span className="text-sm font-medium text-gray-700">{m.password}</span>
            <input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              className={input}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-gray-700">{m.confirm}</span>
            <input
              type="password"
              dir="ltr"
              autoComplete="new-password"
              className={input}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </label>
          {touched && problem ? (
            <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">{m.problems[problem]}</p>
          ) : null}
          <button type="submit" className={primaryButton} disabled={save.isPending}>
            {m.submit}
          </button>
        </form>
      </Card>
    </div>
  );
}

/* ---------- Home: statistics, assignments, library ---------- */

export function StudentAssignments({
  student,
  onOpen,
}: {
  student: StudentSession;
  onOpen: (assignmentId: string) => void;
}) {
  const all = useMessages().siraj;
  const m = all.student;
  const { data: assignments } = useSuspenseQuery(studentHomeQueryOptions(student.workspaceId));
  const live = assignments.filter((item) => item.archivedAt === null);
  const today = todayInDubai();
  const [asking, setAsking] = useState<SirajAssignment | null>(null);
  return (
    <section className="mb-12">
      <SectionTitle>{m.tabs.assignments}</SectionTitle>
      {live.length === 0 ? (
        <Card className="text-center text-gray-600">{m.empty}</Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {live.map((assignment) => (
            <BookCard
              key={assignment.id}
              text={assignment.text}
              progress={progressOf(assignment, student.studentId)}
              onOpen={() => onOpen(assignment.id)}
              ribbon={
                assignment.dueOn ? (
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      isOverdue(assignment.dueOn, today) ? "bg-red-500 text-white" : "bg-white/90 text-orange-600"
                    }`}
                  >
                    {all.assignments.due(assignment.dueOn)}
                  </span>
                ) : null
              }
              note={assignment.note}
              extra={
                readingStatus(progressOf(assignment, student.studentId)) === "completed" ? (
                  <button
                    type="button"
                    className="mt-2 w-full rounded-xl border-2 border-violet-200 bg-violet-50 px-4 py-2.5 font-semibold text-violet-700 transition-colors hover:bg-violet-100"
                    onClick={() => setAsking(assignment)}
                  >
                    <Lightbulb className="me-2 inline h-4 w-4" />
                    {all.questions.button}
                  </button>
                ) : null
              }
            />
          ))}
        </div>
      )}
      {asking ? (
        <Suspense fallback={null}>
          <StudentQuestions assignment={asking} student={student} onClose={() => setAsking(null)} />
        </Suspense>
      ) : null}
    </section>
  );
}

export function StudentLibrary({
  student,
  onOpen,
  onOpenAssignment,
}: {
  student: StudentSession;
  onOpen: (text: SirajText) => void;
  /** Opens a text the teacher assigned (with its questions); without it the assigned shelf is not shown. */
  onOpenAssignment?: (assignmentId: string) => void;
}) {
  const all = useMessages().siraj;
  const m = all.student;
  const { data: library } = useSuspenseQuery(studentLibraryQueryOptions(student.studentId));
  const { data: assignments } = useSuspenseQuery(studentHomeQueryOptions(student.workspaceId));
  const today = todayInDubai();
  // What the teacher asked for and the student has not finished, the nearest due date first.
  const assigned = assignments
    .filter((item) => item.archivedAt === null && readingStatus(progressOf(item, student.studentId)) !== "completed")
    .sort((a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"));
  const shelfList = shelves(library.texts);
  const [shelf, setShelf] = useState<SirajGenre | "all">("all");
  const [theme, setTheme] = useState<SirajTheme | "all">("all");
  const onShelf = shelf === "all" ? library.texts : library.texts.filter((text) => text.genre === shelf);
  const themeList = themesOf(onShelf);
  const shown = theme === "all" || !themeList.includes(theme) ? onShelf : onShelf.filter((text) => text.theme === theme);
  const progressFor = (id: string) => library.reading.find((row) => row.textId === id)?.progress;
  const going = library.reading
    .filter((row) => readingStatus(row.progress) === "reading")
    .sort((a, b) => b.progress.lastReadAt.localeCompare(a.progress.lastReadAt))
    .map((row) => library.texts.find((text) => text.id === row.textId))
    .filter((text): text is SirajText => text !== undefined);
  const fresh = [...library.texts]
    .filter((text) => text.createdAt)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 10);
  const rows: { key: string; title: string; texts: SirajText[] }[] = [
    { key: "continue", title: m.shelves.continue, texts: going },
    { key: "new", title: m.shelves.fresh, texts: library.texts.length > 6 ? fresh : [] },
    { key: "heritage", title: m.shelves.heritage, texts: library.texts.filter((text) => text.collection === "heritage") },
    ...themesOf(library.texts).map((item) => ({
      key: item,
      title: all.theme[item],
      texts: library.texts.filter((text) => text.theme === item),
    })),
  ]
    // A theme shelf with one or two books looks empty; those books stay in the full catalogue below.
    .filter((row) => row.texts.length >= (themesOf(library.texts).includes(row.key as never) ? 3 : 1));
  const pill = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-all ${
      active
        ? "bg-gradient-to-l from-orange-600 to-orange-500 text-white shadow-md"
        : "border-2 border-gray-200 bg-white text-gray-700 hover:border-orange-300"
    }`;

  return (
    <section>
      <p className="mb-5 text-gray-600">
        {m.libraryIntro}
        {library.stages.length > 0
          ? ` ${m.libraryStage(library.stages.map((stage) => all.stage[stage]).join("، "))}`
          : ""}
      </p>
      {onOpenAssignment && assigned.length > 0 ? (
        <Shelf title={m.shelves.assigned}>
          {assigned.map((assignment) => (
            <ShelfBook
              key={assignment.id}
              text={assignment.text}
              progress={progressOf(assignment, student.studentId)}
              onOpen={() => onOpenAssignment(assignment.id)}
              badge={
                assignment.dueOn ? (
                  <span
                    className={`absolute start-2 top-2 rounded-full px-2 py-0.5 text-xs font-bold shadow ${
                      isOverdue(assignment.dueOn, today) ? "bg-red-500 text-white" : "bg-white/95 text-orange-600"
                    }`}
                  >
                    {all.assignments.due(assignment.dueOn)}
                  </span>
                ) : (
                  <span className="absolute start-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-orange-600 shadow">
                    {m.shelves.assignedBadge}
                  </span>
                )
              }
            />
          ))}
        </Shelf>
      ) : null}
      {shelfList.length === 0 ? (
        <Card className="text-center text-gray-600">{m.libraryEmpty}</Card>
      ) : (
        <>
          {rows.map((row) => (
            <Shelf key={row.key} title={row.title}>
              {row.texts.map((text) => (
                <ShelfBook key={text.id} text={text} progress={progressFor(text.id)} onOpen={() => onOpen(text)} />
              ))}
            </Shelf>
          ))}
          <h3 className="mt-4 mb-4 text-xl font-bold text-gray-900">{m.shelves.all}</h3>
          <div className="mb-6 flex flex-wrap gap-2" role="tablist">
            <button type="button" role="tab" aria-selected={shelf === "all"} className={pill(shelf === "all")} onClick={() => setShelf("all")}>
              {m.all}
            </button>
            {shelfList.map((item) => (
              <button
                key={item.genre}
                type="button"
                role="tab"
                aria-selected={shelf === item.genre}
                className={pill(shelf === item.genre)}
                onClick={() => setShelf(item.genre)}
              >
                {all.shelf[item.genre]}
              </button>
            ))}
          </div>
          {themeList.length > 1 ? (
            <div className="-mt-3 mb-6 flex flex-wrap items-center gap-2" aria-label={all.themesLabel}>
              <span className="text-sm font-semibold text-gray-500">{all.themesLabel}:</span>
              {(["all", ...themeList] as const).map((item) => {
                const active = item === theme || (item === "all" && !themeList.includes(theme as SirajTheme));
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(item)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      active ? "bg-violet-600 text-white shadow" : "bg-violet-50 text-violet-700 hover:bg-violet-100"
                    }`}
                  >
                    {item === "all" ? m.all : all.theme[item]}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((text) => (
              <BookCard
                key={text.id}
                text={text}
                progress={library.reading.find((row) => row.textId === text.id)?.progress}
                onOpen={() => onOpen(text)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** One shelf of the library: a titled row of covers that scrolls sideways. */
function Shelf({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="mb-3 flex items-center gap-2 text-xl font-bold text-gray-900">
        <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-orange-500 to-amber-400" aria-hidden="true" />
        {title}
      </h3>
      <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pt-1 pb-4 [scrollbar-width:thin]">{children}</div>
    </section>
  );
}

/** A book standing on a shelf: its cover, title and, once begun, how far it has been read. */
function ShelfBook({
  text,
  progress,
  onOpen,
  badge,
}: {
  text: SirajText;
  progress: SirajProgress | undefined;
  onOpen: () => void;
  badge?: ReactNode;
}) {
  const all = useMessages().siraj;
  const percent = progress ? percentRead(progress, text.pageCount) : 0;
  const done = readingStatus(progress) === "completed";
  return (
    <button type="button" onClick={onOpen} className="group w-36 shrink-0 snap-start text-start sm:w-44">
      <div className="relative overflow-hidden rounded-xl shadow-md ring-1 ring-black/5 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
        <BookCover text={text} className="aspect-[3/4] h-auto" />
        {progress ? (
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/20">
            <div className="h-full bg-gradient-to-l from-orange-500 to-amber-400" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
        {done ? (
          <span className="absolute end-2 top-2 rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-bold text-white shadow">✓</span>
        ) : null}
        {badge}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-bold text-gray-900 group-hover:text-orange-600">{text.title}</p>
      <p className="text-xs text-gray-500">{all.pages(text.pageCount)}</p>
    </button>
  );
}

export function BookCover({ text, className = "h-56" }: { text: SirajText; className?: string }) {
  const { tint, icon: Icon } = COVER[text.genre];
  if (text.coverPath) {
    return (
      <div className={`overflow-hidden bg-gray-100 ${className}`}>
        <img
          src={text.coverPath}
          alt={text.title}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }
  return (
    <div className={`relative flex flex-col items-center justify-center gap-3 overflow-hidden bg-gradient-to-br ${tint} p-5 text-center text-white ${className}`}>
      <span className="absolute -start-10 -top-10 size-40 rounded-full bg-white/10" aria-hidden="true" />
      <span className="absolute -bottom-12 -end-8 size-36 rounded-full bg-white/10" aria-hidden="true" />
      <Icon className="size-12 text-white/90 transition-transform duration-500 group-hover:scale-110" />
      <p className="text-2xl leading-snug font-extrabold drop-shadow-sm">{text.title}</p>
    </div>
  );
}

function BookCard({
  text,
  progress,
  onOpen,
  ribbon,
  note,
  extra,
}: {
  text: SirajText;
  progress: SirajProgress | undefined;
  onOpen: () => void;
  ribbon?: ReactNode;
  note?: string | null;
  extra?: ReactNode;
}) {
  const all = useMessages().siraj;
  const m = all.student;
  const status = readingStatus(progress);
  const percent = progress ? percentRead(progress, text.pageCount) : 0;
  return (
    <div className="group overflow-hidden rounded-2xl border-2 border-gray-100 bg-white shadow-lg transition-all duration-300 hover:-translate-y-2 hover:border-orange-200 hover:shadow-2xl">
      <div className="relative">
        <BookCover text={text} />
        <span className="absolute start-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-orange-600 backdrop-blur-sm">
          {all.stage[text.stage]}
        </span>
        {ribbon ? <span className="absolute end-3 top-3">{ribbon}</span> : null}
        {progress ? (
          <div className="absolute inset-x-0 bottom-0 h-2 bg-gray-200">
            <div className="h-full bg-gradient-to-l from-orange-500 to-blue-500 transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
      </div>
      <div className="p-5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
            {all.genre[text.genre]}
          </span>
          {text.theme ? (
            <span className="inline-block rounded-full bg-violet-100 px-3 py-1 text-xs font-medium text-violet-700">
              {all.theme[text.theme]}
            </span>
          ) : null}
        </div>
        <h3 className="mb-2 line-clamp-2 text-lg font-bold text-gray-900 transition-colors group-hover:text-orange-600">
          {text.title}
        </h3>
        {text.summary ? <p className="mb-1 line-clamp-2 text-sm text-gray-600">{text.summary}</p> : null}
        <p className="mb-4 text-xs text-gray-500">{all.pages(text.pageCount)}</p>
        {note ? <p className="mb-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-800">{note}</p> : null}
        {status === "not_started" ? (
          <button type="button" className={primaryButton} onClick={onOpen}>
            {m.open}
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">{m.progressLabel}</span>
              <span className="font-bold text-orange-600">{percent}%</span>
            </div>
            <button type="button" className={continueButton} onClick={onOpen}>
              {status === "reading" ? m.continue : m.again}
            </button>
          </div>
        )}
        {extra}
      </div>
    </div>
  );
}

/* ---------- Reader ---------- */

export function AssignedReader({
  assignmentId,
  student,
  onClose,
}: {
  assignmentId: string;
  student: StudentSession;
  onClose: () => void;
}) {
  const { data: assignments } = useSuspenseQuery(studentHomeQueryOptions(student.workspaceId));
  const assignment = assignments.find((item) => item.id === assignmentId);
  if (!assignment) return <ReaderShell onClose={onClose} />;
  return <AssignedReading assignment={assignment} student={student} onClose={onClose} />;
}

function AssignedReading({ assignment, student, onClose }: { assignment: SirajAssignment; student: StudentSession; onClose: () => void }) {
  const { data: sheet } = useSuspenseQuery(answerSheetQueryOptions(assignment.id, assignment.text.id));
  // In a book, questions tied to a chapter are offered at that chapter's last page.
  const chapterEnds = [...new Set(sheet.questions.flatMap((question) => (question.afterPage ? [question.afterPage] : [])))];
  const [chapter, setChapter] = useState<number | null>(null);
  return (
    <>
      <Reader
        text={assignment.text}
        progress={progressOf(assignment, student.studentId)}
        onClose={onClose}
        refresh={["siraj-student", student.workspaceId]}
        chapterEnds={chapterEnds}
        onChapterQuestions={setChapter}
        save={(page, started) =>
          saveReading({
            workspaceId: student.workspaceId,
            assignmentId: assignment.id,
            studentId: student.studentId,
            page,
            started,
          })
        }
      />
      {chapter !== null ? (
        <StudentQuestions assignment={assignment} student={student} chapter={chapter} onClose={() => setChapter(null)} />
      ) : null}
    </>
  );
}

export function FreeReader({
  text,
  student,
  onClose,
}: {
  text: SirajText;
  student: StudentSession;
  onClose: () => void;
}) {
  const { data: library } = useSuspenseQuery(studentLibraryQueryOptions(student.studentId));
  return (
    <Reader
      text={text}
      progress={library.reading.find((row) => row.textId === text.id)?.progress}
      onClose={onClose}
      refresh={["siraj-student-library", student.studentId]}
      save={(page, started) =>
        saveFreeReading({
          workspaceId: student.workspaceId,
          textId: text.id,
          studentId: student.studentId,
          page,
          started,
        })
      }
    />
  );
}

/** The dark full-screen frame of the reader; also its loading state. */
export function ReaderShell({ onClose, children }: { onClose?: () => void; children?: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[radial-gradient(ellipse_at_top,#2a2440_0%,#14121c_55%,#0b0a10_100%)] font-siraj" dir="rtl">
      {children ?? (
        <div className="flex flex-1 items-center justify-center">
          {onClose ? (
            <button type="button" onClick={onClose} className="rounded-xl bg-orange-600 px-6 py-3 text-white">
              <X className="size-5" />
            </button>
          ) : (
            <div className="size-12 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
          )}
        </div>
      )}
    </div>
  );
}

/** Story text sizes, phone then wide screen; a story opens at its stage's size (STAGE_SIZE). */
const SIZES = [
  "text-[18px] sm:text-[20px]",
  "text-[20px] sm:text-[24px]",
  "text-[23px] sm:text-[28px]",
  "text-[26px] sm:text-[32px]",
  "text-[29px] sm:text-[36px]",
  "text-[32px] sm:text-[40px]",
] as const;
const STAGE_SIZE: Record<string, number> = { "1-3": 3, "4-5": 2 };

/** The colour of the page: warm paper (the default, easiest on the eyes), plain white, or night. */
const PAPERS = {
  paper: {
    page: "bg-[#FBF6EA] text-[#2B2620] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] ring-1 ring-[#E9DFC9]",
    word: "bg-amber-100 text-orange-800 decoration-orange-400 hover:bg-amber-200",
    muted: "text-[#8A7F6E]",
    frame: "border-[#EADFC8]",
    card: "border-amber-200 bg-white/70",
  },
  white: {
    page: "bg-white text-gray-900 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)]",
    word: "bg-amber-100 text-orange-800 decoration-orange-400 hover:bg-amber-200",
    muted: "text-gray-400",
    frame: "border-gray-100",
    card: "border-amber-200 bg-amber-50/40",
  },
  night: {
    page: "bg-[#1C1D22] text-[#E9E3D5] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] ring-1 ring-white/5",
    word: "bg-amber-400/15 text-amber-300 decoration-amber-400/70 hover:bg-amber-400/25",
    muted: "text-gray-500",
    frame: "border-white/10",
    card: "border-white/10 bg-white/5",
  },
} as const;
type Paper = keyof typeof PAPERS;
const PAPER_ORDER: Paper[] = ["paper", "white", "night"];
const PAPER_KEY = "siraj-reader-paper";

/**
 * Read-aloud for the early grades: the browser's own Arabic voice, when the device has one
 * (no recording, nothing leaves the device). Without an Arabic voice the button does not show.
 */
function useArabicVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const arabic = window.speechSynthesis.getVoices().filter((item) => item.lang.toLowerCase().startsWith("ar"));
      const score = (item: SpeechSynthesisVoice) =>
        (/natural|online|neural/i.test(item.name) ? 4 : 0) + (/ar-(ae|sa)/i.test(item.lang) ? 2 : 0) + (item.localService ? 0 : 1);
      setVoice(arabic.sort((a, b) => score(b) - score(a))[0] ?? null);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, []);
  return voice;
}

function useReadAloud(voice: SpeechSynthesisVoice | null, key: string | number): [boolean, (text: string) => void] {
  const [speaking, setSpeaking] = useState(false);
  // A new page, or leaving the reader, stops the voice.
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setSpeaking(false);
    };
  }, [key]);
  const toggle = (text: string) => {
    if (!voice) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.85;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };
  return [speaking, toggle];
}

function useReaderPaper(): [Paper, () => void] {
  const [paper, setPaper] = useState<Paper>(() => {
    try {
      const saved = window.localStorage.getItem(PAPER_KEY);
      if (saved && saved in PAPERS) return saved as Paper;
    } catch {
      // Storage unavailable: warm paper.
    }
    return "paper";
  });
  return [
    paper,
    () => {
      const next = PAPER_ORDER[(PAPER_ORDER.indexOf(paper) + 1) % PAPER_ORDER.length];
      setPaper(next);
      try {
        window.localStorage.setItem(PAPER_KEY, next);
      } catch {
        // Storage refused: the colour holds for this visit only.
      }
    },
  ];
}
const SIZE_KEY = "siraj-reader-size";

/** The reader's text size for a stage: its stage default until the student changes it, then their
 *  choice for that stage, kept in this browser (a light per-device convenience). */
function useReaderSize(stage: string): [number, (next: number) => void] {
  const key = `${SIZE_KEY}-${stage}`;
  const [size, setSize] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      const saved = raw === null ? NaN : Number(raw);
      if (Number.isInteger(saved) && saved >= 0 && saved < SIZES.length) return saved;
    } catch {
      // Storage unavailable: use the stage default.
    }
    return STAGE_SIZE[stage] ?? 1;
  });
  return [
    size,
    (next) => {
      const value = Math.min(SIZES.length - 1, Math.max(0, next));
      setSize(value);
      try {
        window.localStorage.setItem(key, String(value));
      } catch {
        // Storage refused (private mode): the size holds for this visit only.
      }
    },
  ];
}

/**
 * The reader, for students and (as a preview) for staff. Screen 0 is the cover; 1…n are the pages;
 * n+1 is the story's glossary when it has words. Only pages 1…n are recorded as reading.
 * On a wide screen a page with a picture opens like a book: text on one side, picture on the other.
 */
export function Reader({
  text,
  progress,
  onClose,
  refresh,
  save,
  chapterEnds = [],
  onChapterQuestions,
}: {
  text: SirajText;
  progress: SirajProgress | undefined;
  onClose: () => void;
  refresh: readonly unknown[];
  save: (page: number, started: boolean) => Promise<void>;
  /** Pages that end a chapter with its own questions (assigned books). */
  chapterEnds?: readonly number[];
  onChapterQuestions?: (afterPage: number) => void;
}) {
  const all = useMessages().siraj;
  const m = all.student.reader;
  const queryClient = useQueryClient();
  const { data: pages } = useSuspenseQuery(textPagesQueryOptions(text.id));
  const { data: words } = useSuspenseQuery(textWordsQueryOptions(text.id));
  const total = pages.length;
  const last = total + (words.length > 0 ? 1 : 0);
  // A text opened for the first time starts at its cover; a text already begun opens where it was left.
  const [page, setPage] = useState(() => (progress ? openingPage(progress, total) : 0));
  const [openWord, setOpenWord] = useState<number | null>(null);
  const [size, setSize] = useReaderSize(text.stage);
  const [paper, nextPaper] = useReaderPaper();
  const look = PAPERS[paper];
  const [contents, setContents] = useState(false);
  // A book's chapters: the pages that open with a heading (a story with one heading has none).
  const chapters = pages
    .filter((item) => item.heading)
    .sort((a, b) => a.ordinal - b.ordinal)
    .map((item) => ({ page: item.ordinal, title: item.heading as string }));
  const hasChapters = chapters.length >= 3;
  const turned = useRef(1);
  const started = useRef(progress !== undefined);
  const [finished, setFinished] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  const record = useAction((input: { page: number; started: boolean }) => save(input.page, input.started), {
    onSuccess: () => {
      started.current = true;
      void queryClient.invalidateQueries({ queryKey: [...refresh] });
    },
  });

  // Each page the student opens is recorded, so the teacher sees where they reached.
  useEffect(() => {
    setOpenWord(null);
    scroller.current?.scrollTo({ top: 0 });
    if (total === 0 || page < 1 || page > total) return;
    record.mutate({ page, started: started.current });
    if (page === total) setFinished(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const go = (step: number) => {
    turned.current = step;
    setPage((value) => Math.min(last, Math.max(0, value + step)));
  };
  const jump = (target: number) => {
    turned.current = target >= page ? 1 : -1;
    setContents(false);
    setPage(Math.min(last, Math.max(0, target)));
  };
  // Arabic pages turn leftwards: ← is the next page, → the previous one.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(event.target.tagName)) return;
      if (event.key === "ArrowLeft") go(1);
      else if (event.key === "ArrowRight") go(-1);
      else if (event.key === "Escape") setOpenWord(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  const current = pages.find((item) => item.ordinal === page);
  const voice = useArabicVoice();
  const [speaking, toggleSpeech] = useReadAloud(voice, page);
  const canListen = text.stage === "1-3" && voice !== null && Boolean(current?.body);
  const cover = page === 0;
  const glossary = page > total;
  const chapter = cover ? all.genre[text.genre] : glossary ? m.wordsPage : chapterAt(pages, page) ?? all.genre[text.genre];
  const percent = total ? Math.round((Math.min(Math.max(page, 0), total) / total) * 100) : 0;
  // Fetch the next two pages' pictures ahead, so a page never shows its text before its picture.
  useEffect(() => {
    for (const ahead of [page, page + 1]) {
      const path = pages[ahead]?.imagePath;
      if (path) new Image().src = path;
    }
  }, [page, pages]);
  const round =
    "flex size-10 items-center justify-center rounded-full bg-gray-800 text-white transition-colors hover:bg-gray-700 disabled:opacity-40";
  const spread = Boolean(current?.imagePath);
  // On a laptop a page with a picture opens like a book: text on the right page, picture on the left.
  const book = spread && !cover && !glossary;

  const body = (
    <p
      className={`${SIZES[size]} font-story whitespace-pre-wrap ${
        text.stage === "1-3" ? "leading-[2.3]" : "leading-[2.05]"
      } ${text.genre === "poem" ? "text-center font-semibold" : ""}`}
    >
      {markWords(current?.body ?? "", words).map((piece, i) =>
        piece.word ? (
          <span key={i} className="relative">
            <button
              type="button"
              title={m.wordTip}
              aria-expanded={openWord === i}
              onClick={() => setOpenWord(openWord === i ? null : i)}
              className={`rounded-md px-0.5 font-semibold underline decoration-dotted underline-offset-8 ${look.word}`}
            >
              {piece.text}
            </button>
            {openWord === i ? (
              <span
                role="tooltip"
                className="absolute start-0 top-full z-10 mt-2 block w-64 rounded-xl bg-indigo-950 px-4 py-3 text-base leading-relaxed font-normal whitespace-normal text-white shadow-xl sm:w-72"
              >
                <span className="mb-1 block font-bold text-amber-300">{piece.word.word}</span>
                {piece.word.meaning}
              </span>
            ) : null}
          </span>
        ) : (
          <span key={i}>{piece.text}</span>
        ),
      )}
    </p>
  );

  return (
    <ReaderShell>
      <div className="border-b border-gray-700 bg-black/50 px-4 py-3 backdrop-blur-lg sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            <button type="button" onClick={onClose} className={round} aria-label={m.close}>
              <X className="size-6" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold text-white">{text.title}</h2>
              <p className="truncate text-sm text-gray-400">{chapter}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full bg-gray-800 px-4 py-2 text-sm font-medium text-white md:inline">
              {cover ? m.coverPage : glossary ? m.wordsPage : m.page(page, total)}
            </span>
            {hasChapters ? (
              <button type="button" className={round} aria-label={m.contents} title={m.contents} onClick={() => setContents(!contents)}>
                <List className="size-5" />
              </button>
            ) : null}
            {canListen ? (
              <button
                type="button"
                className={`${round} ${speaking ? "!bg-orange-500 !text-white" : ""}`}
                aria-label={speaking ? m.stopListening : m.listen}
                title={speaking ? m.stopListening : m.listen}
                aria-pressed={speaking}
                onClick={() => toggleSpeech(`${current?.heading ? `${current.heading}. ` : ""}${current?.body ?? ""}`)}
              >
                {speaking ? <Square className="size-5" /> : <Volume2 className="size-5" />}
              </button>
            ) : null}
            <button type="button" className={round} aria-label={m.paper} title={m.papers[paper]} onClick={nextPaper}>
              <Palette className="size-5" />
            </button>
            <button type="button" className={round} aria-label={m.smaller} disabled={size === 0} onClick={() => setSize(size - 1)}>
              <span className="text-sm font-bold">أ−</span>
            </button>
            <button type="button" className={round} aria-label={m.bigger} disabled={size === SIZES.length - 1} onClick={() => setSize(size + 1)}>
              <span className="text-lg font-bold">أ+</span>
            </button>
            <button
              type="button"
              className={`${round} hidden sm:flex`}
              aria-label={m.fullscreen}
              onClick={() =>
                document.fullscreenElement
                  ? void document.exitFullscreen()
                  : void document.documentElement.requestFullscreen()
              }
            >
              <Maximize2 className="size-5" />
            </button>
          </div>
        </div>
        <div className="mx-auto mt-3 flex max-w-7xl items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-700">
            <div className="h-full bg-gradient-to-l from-orange-500 to-blue-500 transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
          <span className="min-w-12 text-start text-sm font-medium text-white" dir="ltr">
            {percent}%
          </span>
        </div>
      </div>

      {contents ? (
        <div className="absolute inset-x-0 top-[7.5rem] z-20 mx-auto max-w-md px-4">
          <nav aria-label={m.contents} className="max-h-[60vh] overflow-y-auto rounded-2xl bg-white p-4 text-gray-900 shadow-2xl">
            <p className="mb-3 text-lg font-bold">{m.contents}</p>
            <ol className="space-y-1">
              {chapters.map((item) => (
                <li key={item.page}>
                  <button
                    type="button"
                    onClick={() => jump(item.page)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-start transition-colors hover:bg-orange-50 ${
                      chapterAt(pages, page) === item.title && page >= item.page ? "bg-orange-50 font-bold text-orange-700" : ""
                    }`}
                  >
                    <span className="font-story text-lg">{item.title}</span>
                    <span className="text-sm text-gray-400">{item.page}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      ) : null}
      <div
        ref={scroller}
        className="flex-1 overflow-y-auto"
        onTouchStart={(event) => {
          touch.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          const from = touch.current;
          const to = event.changedTouches[0]?.clientX;
          touch.current = null;
          if (from === null || to === undefined || Math.abs(to - from) < 70) return;
          go(to > from ? 1 : -1);
        }}
      >
        <div className={`relative mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-24 ${book ? "max-w-[96rem]" : "max-w-6xl"}`}>
          {/* Laptop: big page-turn arrows on both sides of the book (right = back, left = forward). */}
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => go(-1)}
            aria-label={m.previous}
            className="absolute start-6 top-1/2 z-10 hidden size-14 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white shadow-lg backdrop-blur transition-all hover:scale-110 hover:bg-white/20 disabled:invisible lg:flex"
          >
            <ChevronRight className="size-8" />
          </button>
          <button
            type="button"
            disabled={page >= last}
            onClick={() => go(1)}
            aria-label={m.next}
            className="absolute end-6 top-1/2 z-10 hidden size-14 -translate-y-1/2 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg shadow-orange-900/40 transition-all hover:scale-110 hover:bg-orange-400 disabled:invisible lg:flex"
          >
            <ChevronLeft className="size-8" />
          </button>
          <article
            key={page}
            className={`siraj-turn relative min-h-[60vh] rounded-3xl p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] transition-colors duration-300 sm:p-10 ${
              book ? "lg:grid lg:h-[calc(100dvh-14rem)] lg:min-h-[34rem] lg:grid-cols-2 lg:overflow-hidden lg:p-0" : "lg:min-h-[calc(100dvh-14rem)] lg:px-16"
            } ${look.page}`}
            style={{ ["--siraj-turn" as string]: turned.current > 0 ? "-18px" : "18px" }}
          >
            {cover ? (
              <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,22rem)_1fr]">
                {text.coverPath ? (
                  <img
                    src={text.coverPath}
                    alt={text.title}
                    className="mx-auto max-h-[60vh] w-full max-w-sm rounded-2xl border-4 border-amber-200 object-cover shadow-xl"
                  />
                ) : (
                  <BookCover text={text} className="mx-auto h-80 w-full max-w-sm rounded-2xl" />
                )}
                <div className="space-y-4 text-center lg:text-start">
                  <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">{all.stage[text.stage]}</span>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">{all.genre[text.genre]}</span>
                    {text.theme ? (
                      <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-medium text-violet-700">{all.theme[text.theme]}</span>
                    ) : null}
                  </div>
                  <h3 className={`font-story pb-3 text-4xl leading-[1.7] font-bold sm:text-5xl ${gradientText}`}>{text.title}</h3>
                  {text.subtitle ? <p className={`font-story text-2xl ${look.muted}`}>{text.subtitle}</p> : null}
                  {text.summary ? <p className="font-story text-xl leading-loose sm:text-2xl sm:leading-loose">{text.summary}</p> : null}
                  <p className={`text-sm ${look.muted}`}>
                    {all.pages(total)}
                    {hasChapters ? ` · ${m.chapters(chapters.length)}` : ""}
                  </p>
                  {progress && page === 0 && readingStatus(progress) === "reading" ? (
                    <button
                      type="button"
                      onClick={() => jump(openingPage(progress, total))}
                      className="me-3 rounded-xl border-2 border-orange-400 px-6 py-3 text-lg font-bold text-orange-600 transition-all hover:bg-orange-50"
                    >
                      {m.resume(openingPage(progress, total))}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-10 py-3 text-lg font-bold text-white shadow-lg transition-all hover:scale-105"
                  >
                    {m.start}
                  </button>
                </div>
              </div>
            ) : glossary ? (
              <>
                <h3 className={`mb-2 text-2xl font-bold ${gradientText}`}>{m.wordsTitle}</h3>
                <p className={`mb-6 text-sm ${look.muted}`}>{m.wordsHint}</p>
                <dl className="grid gap-4 sm:grid-cols-2">
                  {words.map((item) => (
                    <div key={item.word} className={`rounded-2xl border p-5 ${look.card}`}>
                      <dt className="font-story mb-1 text-2xl font-bold text-orange-700">{item.word}</dt>
                      <dd className="font-story text-lg leading-loose opacity-80">{item.meaning}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <>
                <span className={`absolute inset-x-0 bottom-4 text-center text-sm font-medium ${look.muted} ${book ? "lg:hidden" : ""}`}>— {page} —</span>
                {book ? (
                  <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-[1] hidden w-16 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/15 to-transparent lg:block" />
                ) : null}
                <div className={spread ? "grid items-start gap-8 lg:contents" : "lg:mx-auto lg:max-w-3xl lg:py-6"}>
                  <div className={spread ? "lg:order-1 lg:flex lg:flex-col lg:overflow-y-auto lg:px-14 lg:py-10" : ""}>
                    {/* my-auto centres a short page; a long one starts at its top and scrolls inside the page. */}
                    <div className={spread ? "lg:my-auto" : ""}>
                    {current?.heading ? (
                      <h3 className={`mb-6 text-2xl font-bold lg:text-3xl ${gradientText}`}>{current.heading}</h3>
                    ) : null}
                    {body}
                    {onChapterQuestions && chapterEnds.includes(page) ? (
                      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/80 px-5 py-4">
                        <p className="font-bold text-orange-800">{m.chapterQuestions}</p>
                        <button
                          type="button"
                          className="rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-5 py-2 font-bold text-white shadow-md hover:from-orange-700"
                          onClick={() => onChapterQuestions(page)}
                        >
                          {m.answerNow}
                        </button>
                      </div>
                    ) : null}
                    {finished && page === total ? (
                      <p className="mt-10 rounded-2xl bg-gradient-to-l from-orange-100 to-blue-100 px-6 py-4 text-center text-lg font-bold text-gray-800">
                        {text.genre === "book" ? m.doneBook : m.done}
                      </p>
                    ) : null}
                    {book ? <p className={`mt-8 hidden text-center text-sm font-medium lg:block ${look.muted}`}>— {page} —</p> : null}
                    </div>
                  </div>
                  {current?.imagePath ? (
                    <figure className="relative -order-1 overflow-hidden lg:order-2 lg:h-full">
                      {/* The same picture, blurred, fills the page around it, so nothing in it is cut off. */}
                      <img src={current.imagePath} alt="" aria-hidden className="absolute inset-0 hidden size-full scale-110 object-cover opacity-60 blur-2xl lg:block" />
                      <img
                        src={current.imagePath}
                        alt={current.imageAlt ?? ""}
                        className={`relative mx-auto max-h-[26rem] w-auto max-w-full rounded-2xl border-4 object-contain shadow-lg lg:size-full lg:max-h-none lg:rounded-none lg:border-0 lg:shadow-none ${look.frame}`}
                      />
                    </figure>
                  ) : null}
                </div>
              </>
            )}
          </article>
        </div>
      </div>

      <div className="border-t border-gray-700 bg-black/50 px-4 py-3 backdrop-blur-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => go(-1)}
            className="rounded-xl bg-gray-800 px-6 py-3 font-semibold text-white transition-colors hover:bg-gray-700 disabled:opacity-40"
          >
            {m.previous}
          </button>
          <span className="hidden text-xs text-gray-500 sm:inline">{m.keysHint}</span>
          {page < last ? (
            <button
              type="button"
              onClick={() => go(1)}
              className="rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-8 py-3 font-semibold text-white transition-all hover:scale-105 hover:shadow-lg"
            >
              {cover ? m.start : m.next}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gradient-to-l from-orange-500 to-blue-500 px-8 py-3 font-semibold text-white transition-all hover:scale-105 hover:shadow-lg"
            >
              {m.finish}
            </button>
          )}
        </div>
      </div>
    </ReaderShell>
  );
}

/* ---------- Comprehension questions ---------- */

export function StudentQuestions({
  assignment,
  student,
  onClose,
  chapter,
}: {
  assignment: SirajAssignment;
  student: StudentSession;
  onClose: () => void;
  /** Only the questions of the chapter that ends at this page (opened from inside the book). */
  chapter?: number;
}) {
  const m = useMessages().siraj.questions;
  const { data: sheet } = useSuspenseQuery(answerSheetQueryOptions(assignment.id, assignment.text.id));
  const { data: pages } = useSuspenseQuery(textPagesQueryOptions(assignment.text.id));
  // A chapter's title: the last heading at or before the page that ends it.
  const chapterTitle = (afterPage: number) =>
    [...pages].reverse().find((item) => item.ordinal <= afterPage && item.heading)?.heading ?? m.chapterOf(afterPage);
  const shown = chapter === undefined ? sheet.questions : sheet.questions.filter((question) => question.afterPage === chapter);
  const grouped = sheet.questions.some((question) => question.afterPage !== null);
  const mine = new Map(sheet.answers.filter((row) => row.studentId === student.studentId).map((row) => [row.ordinal, row]));
  const reviews = new Map(sheet.reviews.filter((row) => row.studentId === student.studentId).map((row) => [row.ordinal, row]));
  const [drafts, setDrafts] = useState<Record<number, string>>(() =>
    Object.fromEntries(sheet.questions.map((question) => [question.ordinal, mine.get(question.ordinal)?.answer ?? ""])),
  );
  const save = useAction(saveAnswers, { invalidate: [["siraj-answers", assignment.id]], success: m.saved });
  const answered = mine.size > 0;
  const changed = sheet.questions.some((question) => (drafts[question.ordinal] ?? "").trim() !== (mine.get(question.ordinal)?.answer ?? ""));
  const empty = sheet.questions.every((question) => (drafts[question.ordinal] ?? "").trim() === "");

  return (
    <Modal
      title={m.title(assignment.text.title)}
      onClose={onClose}
      wide
      footer={
        sheet.released || sheet.questions.length === 0 ? (
          <button type="button" className={quietButton} onClick={onClose}>
            ✓
          </button>
        ) : (
          <button
            type="button"
            className={primary}
            disabled={save.isPending || empty || !changed}
            onClick={() =>
              save.mutate({
                workspaceId: student.workspaceId,
                assignmentId: assignment.id,
                studentId: student.studentId,
                items: sheet.questions.map((question) => ({
                  ordinal: question.ordinal,
                  answer: drafts[question.ordinal] ?? "",
                  exists: mine.has(question.ordinal),
                  changed: (drafts[question.ordinal] ?? "").trim() !== (mine.get(question.ordinal)?.answer ?? ""),
                })),
              })
            }
          >
            {save.isPending ? "…" : m.save}
          </button>
        )
      }
    >
      {sheet.questions.length === 0 ? (
        <p className="text-gray-600">{m.none}</p>
      ) : (
        <>
          <p className={`rounded-xl px-4 py-3 text-sm ${sheet.released ? "bg-green-50 text-green-800" : answered ? "bg-blue-50 text-blue-800" : "bg-violet-50 text-violet-800"}`}>
            {sheet.released ? m.released : answered ? m.waiting : m.intro}
          </p>
          <ol className="space-y-5">
            {shown.map((question, index) => {
              const review = reviews.get(question.ordinal);
              const opensGroup = grouped && (index === 0 || shown[index - 1].afterPage !== question.afterPage);
              return (
                <li key={question.ordinal} className="space-y-2">
                  {opensGroup ? (
                    <h4 className="border-b border-orange-200 pb-1 pt-2 text-base font-extrabold text-orange-700">
                      {question.afterPage ? chapterTitle(question.afterPage) : m.wholeText}
                    </h4>
                  ) : null}
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                      {question.ordinal}
                    </span>
                    <p className="font-semibold leading-relaxed text-gray-900">{question.prompt}</p>
                  </div>
                  <textarea
                    className={`${inputClass} min-h-[90px] text-base leading-relaxed`}
                    value={drafts[question.ordinal] ?? ""}
                    placeholder={m.placeholder}
                    maxLength={2000}
                    disabled={sheet.released}
                    onChange={(event) => setDrafts((all) => ({ ...all, [question.ordinal]: event.target.value }))}
                  />
                  {sheet.released ? (
                    review ? (
                      <div className="space-y-1 rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                        <LevelBadge level={review.level} />
                        {review.comment ? (
                          <p className="text-sm leading-relaxed text-gray-700">
                            <span className="font-semibold">{m.teacherNote}: </span>
                            {review.comment}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500">{m.noReview}</p>
                    )
                  ) : null}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Modal>
  );
}
