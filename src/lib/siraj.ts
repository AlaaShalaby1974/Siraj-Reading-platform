/**
 * Pure helpers for Siraj, the school reading platform: reading status, class summaries and the
 * checks a form makes before sending. The database checks every rule again.
 */
import type { SirajAssignment, SirajGenre, SirajProgress, SirajStage, SirajTheme } from "./domain";

export const SIRAJ_STAGES: readonly SirajStage[] = ["1-3", "4-5", "6-7", "8-9", "10-12"];
/** The themes of the series, in the order they are shown. */
export const SIRAJ_THEMES: readonly SirajTheme[] = [
  "adventure",
  "mystery",
  "science_fiction",
  "history_heritage",
  "identity",
  "relationships",
  "environment",
];
/** The library's shelves, in the order they are shown. */
export const SIRAJ_GENRES: readonly SirajGenre[] = ["story", "informational", "poem", "book", "other"];

/** The library stage of a grade (1–12 by its ordinal): 1–3, 4–5, 6–7, 8–9, 10–12. */
export function stageOfGrade(ordinal: number | null): SirajStage | null {
  if (ordinal === null || !Number.isFinite(ordinal) || ordinal < 1) return null;
  if (ordinal <= 3) return "1-3";
  if (ordinal <= 5) return "4-5";
  if (ordinal <= 7) return "6-7";
  if (ordinal <= 9) return "8-9";
  return "10-12";
}

/** The themes present in a list of texts, in series order. */
export function themesOf<T extends { theme: SirajTheme | null }>(texts: readonly T[]): SirajTheme[] {
  return SIRAJ_THEMES.filter((theme) => texts.some((text) => text.theme === theme));
}

/** The library on shelves: the texts of each genre in order, empty shelves left out. */
export function shelves<T extends { genre: SirajGenre }>(texts: readonly T[]): { genre: SirajGenre; texts: T[] }[] {
  return SIRAJ_GENRES.map((genre) => ({ genre, texts: texts.filter((text) => text.genre === genre) })).filter(
    (shelf) => shelf.texts.length > 0,
  );
}

/** The chapter a page belongs to: the last heading at or before it. */
export function chapterAt(pages: readonly { ordinal: number; heading: string | null }[], page: number): string | null {
  let heading: string | null = null;
  for (const item of [...pages].sort((a, b) => a.ordinal - b.ordinal)) {
    if (item.ordinal > page) break;
    if (item.heading) heading = item.heading;
  }
  return heading;
}

export type ReadingStatus = "not_started" | "reading" | "completed";

export function readingStatus(progress: SirajProgress | undefined): ReadingStatus {
  if (!progress) return "not_started";
  return progress.completedAt ? "completed" : "reading";
}

export function progressOf(
  assignment: SirajAssignment,
  studentId: string,
): SirajProgress | undefined {
  return assignment.progress.find((row) => row.studentId === studentId);
}

/** Share of the text read, by the furthest page reached (0–100, whole numbers). */
export function percentRead(progress: SirajProgress | undefined, pageCount: number): number {
  if (!progress || pageCount <= 0) return 0;
  return Math.min(100, Math.round((progress.furthestPage / pageCount) * 100));
}

export type ClassSummary = {
  total: number;
  completed: number;
  reading: number;
  notStarted: number;
};

/** How a class stands on one assignment, counted over the students currently enrolled. */
export function classSummary(
  assignment: SirajAssignment,
  studentIds: readonly string[],
): ClassSummary {
  let completed = 0;
  let reading = 0;
  for (const id of studentIds) {
    const status = readingStatus(progressOf(assignment, id));
    if (status === "completed") completed += 1;
    else if (status === "reading") reading += 1;
  }
  return {
    total: studentIds.length,
    completed,
    reading,
    notStarted: studentIds.length - completed - reading,
  };
}

export function isOverdue(dueOn: string | null, today: string): boolean {
  return dueOn !== null && dueOn < today;
}

/** The page a student opens: where they stopped, or the first page. */
export function openingPage(progress: SirajProgress | undefined, pageCount: number): number {
  if (!progress) return 1;
  return Math.min(Math.max(progress.currentPage, 1), Math.max(pageCount, 1));
}

const TEMPORARY = /^[a-z2-9]{4}-[a-z2-9]{4}$/;

export type PasswordProblem = "too_short" | "looks_temporary" | "mismatch";

/** A new password a student chooses on first sign-in. */
export function passwordProblem(password: string, confirm: string): PasswordProblem | null {
  if (password.length < 8) return "too_short";
  if (TEMPORARY.test(password)) return "looks_temporary";
  if (password !== confirm) return "mismatch";
  return null;
}

/* ---------- Student accounts from the school's list ---------- */

/** Same value as STUDENT_DOMAIN in supabase/functions/siraj-accounts/accounts.ts. */
export const STUDENT_DOMAIN = "student.siraj.invalid";

/** What the sign-in box holds → the address to sign in with: a user name ("20341.3fa2") gets the
 *  reserved student domain; an email stays as typed. */
export function signInAddress(input: string): string {
  const value = input.trim();
  return value.includes("@") ? value : `${value.toLowerCase()}@${STUDENT_DOMAIN}`;
}

const NUMBER = /^[a-z0-9][a-z0-9-]{0,19}$/;

/** A student number as the function accepts it, or null. Arabic-Indic digits become 0–9. */
export function normaliseNumber(raw: string): string | null {
  const value = raw
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, "")
    .toLowerCase();
  return NUMBER.test(value) ? value : null;
}

/** A name compared loosely: no diacritics or tatweel, one alef, ى→ي, ة→ه, single spaces. */
export function nameKey(name: string): string {
  return name
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const NAME_HEADERS = ["الاسم", "اسم الطالب", "الطالب", "name", "student name", "student"];
const NUMBER_HEADERS = ["رقم الطالب", "الرقم", "رقم", "الرقم الأكاديمي", "student number", "student id", "number", "id"];

export type ListRow = { line: number; name: string; number: string };
export type ListProblem = "no_columns" | "empty";

const cellText = (cell: unknown) =>
  cell === null || cell === undefined ? "" : String(cell).trim();

/** Rows of the uploaded sheet → name and number of each student. The header row is found by its
 *  titles (Arabic or English) within the first five rows; blank rows are skipped. */
export function readStudentList(rows: readonly (readonly unknown[])[]): ListRow[] | ListProblem {
  const headerAt = rows.slice(0, 5).findIndex((row) => {
    const titles = row.map((cell) => nameKey(cellText(cell)));
    return (
      titles.some((t) => NAME_HEADERS.map(nameKey).includes(t)) &&
      titles.some((t) => NUMBER_HEADERS.map(nameKey).includes(t))
    );
  });
  if (headerAt < 0) return "no_columns";
  const titles = (rows[headerAt] ?? []).map((cell) => nameKey(cellText(cell)));
  const nameCol = titles.findIndex((t) => NAME_HEADERS.map(nameKey).includes(t));
  const numberCol = titles.findIndex((t) => NUMBER_HEADERS.map(nameKey).includes(t));
  const list: ListRow[] = [];
  rows.slice(headerAt + 1).forEach((row, index) => {
    const name = cellText(row[nameCol]);
    const number = cellText(row[numberCol]);
    if (name === "" && number === "") return;
    list.push({ line: headerAt + index + 2, name, number });
  });
  return list.length === 0 ? "empty" : list;
}

export type RowIssue = "no_number" | "bad_number" | "not_in_class" | "has_account" | "repeated";
export type ListPlan = {
  /** Accounts to create, in the list's order. */
  create: { studentId: string; studentNumber: string; displayName: string; line: number }[];
  /** Rows not used, with the reason. */
  skipped: { line: number; name: string; number: string; issue: RowIssue }[];
  /** Students of the class with no account who are not in the list. */
  missing: string[];
};

/** Matches the list to the class roster: by student number first (the roster's reference), then by name. */
export function planAccounts(
  list: readonly ListRow[],
  students: readonly { id: string; displayName: string; externalRef: string | null }[],
  hasAccount: (studentId: string) => boolean,
): ListPlan {
  const plan: ListPlan = { create: [], skipped: [], missing: [] };
  const used = new Set<string>();
  const numbers = new Set<string>();
  for (const row of list) {
    const skip = (issue: RowIssue) => plan.skipped.push({ ...row, issue });
    if (row.number === "") {
      skip("no_number");
      continue;
    }
    const number = normaliseNumber(row.number);
    if (!number) {
      skip("bad_number");
      continue;
    }
    const byNumber = students.filter(
      (s) => s.externalRef !== null && normaliseNumber(s.externalRef) === number,
    );
    const byName = students.filter((s) => nameKey(s.displayName) === nameKey(row.name));
    const student = byNumber.length === 1 ? byNumber[0] : byName.length === 1 ? byName[0] : undefined;
    if (!student) {
      skip("not_in_class");
      continue;
    }
    if (used.has(student.id) || numbers.has(number)) {
      skip("repeated");
      continue;
    }
    used.add(student.id);
    numbers.add(number);
    if (hasAccount(student.id)) {
      skip("has_account");
      continue;
    }
    plan.create.push({
      studentId: student.id,
      studentNumber: number,
      displayName: student.displayName,
      line: row.line,
    });
  }
  plan.missing = students
    .filter((s) => !used.has(s.id) && !hasAccount(s.id))
    .map((s) => s.displayName);
  return plan;
}

/** Splits a list into batches the function accepts. */
export function batches<T>(items: readonly T[], size = 40): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** A student's numbers on the Siraj home page, from assigned and free reading alike. */
export function studentStats(
  assignments: readonly SirajAssignment[],
  studentId: string,
  free: readonly { progress: SirajProgress }[],
): { completed: number; reading: number; pages: number; open: number } {
  const assigned = assignments
    .map((assignment) => ({ assignment, progress: progressOf(assignment, studentId) }))
    .filter((row) => row.assignment.archivedAt === null || row.progress !== undefined);
  const all = [
    ...assigned.flatMap((row) => (row.progress ? [row.progress] : [])),
    ...free.map((row) => row.progress),
  ];
  return {
    completed: all.filter((progress) => progress.completedAt !== null).length,
    reading: all.filter((progress) => progress.completedAt === null).length,
    pages: all.reduce((sum, progress) => sum + progress.furthestPage, 0),
    open: assigned.filter(
      (row) => row.assignment.archivedAt === null && !row.progress?.completedAt,
    ).length,
  };
}

/** Today in the UAE as YYYY-MM-DD, the default work date. */
export function todayInDubai(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(now);
}

/** The class dashboard: accounts, assignments and who reads most, over the students enrolled now. */
export type ClassStats = {
  students: number;
  withAccounts: number;
  /** Accounts whose student has signed in and chosen a password. */
  active: number;
  liveAssignments: number;
  /** Completed student–assignment pairs over all pairs (0–100), null with nothing assigned. */
  completion: number | null;
  /** Completed student–assignment pairs, and all pairs. */
  done: number;
  pairs: number;
  /** Students who opened at least one text (assigned or free). */
  readers: number;
  pages: number;
  perAssignment: { id: string; title: string; dueOn: string | null; summary: ClassSummary }[];
  top: { studentId: string; pages: number; completed: number }[];
};

export function classStats(
  studentIds: readonly string[],
  assignments: readonly SirajAssignment[],
  accounts: readonly { studentId: string; mustChangePassword: boolean; disabledAt: string | null }[],
  free: readonly { progress: SirajProgress }[],
): ClassStats {
  const live = assignments.filter((item) => item.archivedAt === null);
  const enrolled = new Set(studentIds);
  const open = accounts.filter((row) => row.disabledAt === null && enrolled.has(row.studentId));
  const perAssignment = live.map((item) => ({
    id: item.id,
    title: item.text.title,
    dueOn: item.dueOn,
    summary: classSummary(item, studentIds),
  }));
  const pairs = live.length * studentIds.length;
  const done = perAssignment.reduce((sum, row) => sum + row.summary.completed, 0);
  const byStudent = studentIds.map((studentId) => {
    const all = [
      ...live.flatMap((item) => {
        const progress = progressOf(item, studentId);
        return progress ? [progress] : [];
      }),
      ...free.filter((row) => row.progress.studentId === studentId).map((row) => row.progress),
    ];
    return {
      studentId,
      pages: all.reduce((sum, progress) => sum + progress.furthestPage, 0),
      completed: all.filter((progress) => progress.completedAt !== null).length,
    };
  });
  return {
    students: studentIds.length,
    withAccounts: open.length,
    active: open.filter((row) => !row.mustChangePassword).length,
    liveAssignments: live.length,
    completion: pairs === 0 ? null : Math.round((done / pairs) * 100),
    done,
    pairs,
    readers: byStudent.filter((row) => row.pages > 0).length,
    pages: byStudent.reduce((sum, row) => sum + row.pages, 0),
    perAssignment,
    top: byStudent
      .filter((row) => row.pages > 0)
      .sort((a, b) => b.pages - a.pages || b.completed - a.completed)
      .slice(0, 5),
  };
}

/* ---------- Story words in the reader ---------- */

const MARKS = "[\\u064B-\\u0652\\u0670\\u0640]*";
const LETTER = "\\u0621-\\u064A\\u0671-\\u06D3";

/** A pattern that finds a story word inside the text: with or without its vowel marks, with a
 *  leading و/ف/ب/ل/ك/ال (also optional inside a phrase: مواد الرصف → مواد رصف), any ending (ثبّت → ثبّتوا), and ة that becomes ت before an ending (عيّنة → عيّنتنا). */
function wordPattern(word: string): string {
  const bare = word.replace(/[\u064B-\u0652\u0670\u0640]/g, "").trim();
  const parts = bare.split(/\s+/).map((whole) => {
    const article = whole.startsWith("ال") && whole.length > 3;
    const part = article ? whole.slice(2) : whole;
    const stem = part.endsWith("ة") ? part.slice(0, -1) : part;
    const letters = [...stem].map((ch) => ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + MARKS).join("");
    const core = part.endsWith("ة") ? `${letters}[ةت]${MARKS}` : letters;
    return article ? `(?:ال${MARKS})?${core}` : core;
  });
  return parts.join(`\\s+`);
}

export type TextPiece = { text: string; word?: { word: string; meaning: string } };

/** Splits a page into plain pieces and story words; each word is marked once on the page (its first use). */
export function markWords(body: string, words: readonly { word: string; meaning: string }[]): TextPiece[] {
  const found: { start: number; end: number; word: { word: string; meaning: string } }[] = [];
  for (const item of words) {
    if (item.word.trim() === "") continue;
    const pattern = new RegExp(
      `(?<![${LETTER}\\u064B-\\u0652\\u0670\\u0640])((?:و|ف)?(?:ب|ل|ك)?${MARKS})((?:ال)?${MARKS}${wordPattern(item.word)}[${LETTER}\\u064B-\\u0652]*)`,
      "u",
    );
    const match = pattern.exec(body);
    if (!match) continue;
    const start = match.index + match[1].length;
    const end = start + match[2].length;
    if (found.some((other) => start < other.end && other.start < end)) continue;
    found.push({ start, end, word: item });
  }
  found.sort((a, b) => a.start - b.start);
  const pieces: TextPiece[] = [];
  let at = 0;
  for (const item of found) {
    if (item.start > at) pieces.push({ text: body.slice(at, item.start) });
    pieces.push({ text: body.slice(item.start, item.end), word: item.word });
    at = item.end;
  }
  if (at < body.length) pieces.push({ text: body.slice(at) });
  return pieces;
}
