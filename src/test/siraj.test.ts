import { describe, expect, it } from "vitest";
import type { SirajAssignment, SirajProgress } from "@/lib/domain";
import {
  classSummary,
  batches,
  classStats,
  chapterAt,
  shelves,
  stageOfGrade,
  normaliseNumber,
  planAccounts,
  readStudentList,
  signInAddress,
  isOverdue,
  openingPage,
  passwordProblem,
  percentRead,
  readingStatus,
} from "@/lib/siraj";

const progress = (studentId: string, furthest: number, done = false): SirajProgress => ({
  studentId,
  currentPage: furthest,
  furthestPage: furthest,
  completedAt: done ? "2026-12-26T10:00:00Z" : null,
  lastReadAt: "2026-12-26T10:00:00Z",
});

const assignment = (rows: SirajProgress[]): SirajAssignment => ({
  id: "a1",
  workspaceId: "w",
  classId: "c",
  text: {
    id: "t",
    title: "الطائر الحر",
    summary: null,
    stage: "4-5",
    genre: "story",
    theme: null,
    subtitle: null,
    coverPath: null,
    pageCount: 4,
  },
  dueOn: null,
  note: null,
  createdAt: "2026-12-26T09:00:00Z",
  archivedAt: null,
  progress: rows,
});

describe("reading status", () => {
  it("is not started, reading or completed", () => {
    expect(readingStatus(undefined)).toBe("not_started");
    expect(readingStatus(progress("s", 2))).toBe("reading");
    expect(readingStatus(progress("s", 4, true))).toBe("completed");
  });

  it("measures by the furthest page reached", () => {
    expect(percentRead(undefined, 4)).toBe(0);
    expect(percentRead(progress("s", 1), 4)).toBe(25);
    expect(percentRead(progress("s", 4, true), 4)).toBe(100);
    expect(percentRead(progress("s", 2), 0)).toBe(0);
  });

  it("counts the enrolled class only, not students who left", () => {
    const summary = classSummary(
      assignment([progress("s1", 4, true), progress("s2", 2), progress("gone", 4, true)]),
      ["s1", "s2", "s3"],
    );
    expect(summary).toEqual({ total: 3, completed: 1, reading: 1, notStarted: 1 });
  });

  it("reopens where the student stopped", () => {
    expect(openingPage(undefined, 4)).toBe(1);
    expect(openingPage({ ...progress("s", 3), currentPage: 2 }, 4)).toBe(2);
    expect(openingPage(progress("s", 9), 4)).toBe(4);
  });

  it("knows an overdue assignment", () => {
    expect(isOverdue("2026-12-20", "2026-12-26")).toBe(true);
    expect(isOverdue("2026-12-26", "2026-12-26")).toBe(false);
    expect(isOverdue(null, "2026-12-26")).toBe(false);
  });
});

describe("forms", () => {
  it("asks for a real new password on first sign-in", () => {
    expect(passwordProblem("short", "short")).toBe("too_short");
    expect(passwordProblem("k7mp-3xq9", "k7mp-3xq9")).toBe("looks_temporary");
    expect(passwordProblem("سراج-2026-قراءة", "سراج-2026-قراءه")).toBe("mismatch");
    expect(passwordProblem("my reading 2026", "my reading 2026")).toBeNull();
  });

  it("reads the school's list: header found by its titles, blanks skipped", () => {
    expect(readStudentList([["قائمة الصف الخامس"], ["رقم الطالب", "اسم الطالب"], ["٢٠٣٤١", "أحمد"], [null, null], [" 20342 ", "سارة"]])).toEqual([
      { line: 3, name: "أحمد", number: "٢٠٣٤١" },
      { line: 5, name: "سارة", number: "20342" },
    ]);
    expect(readStudentList([["Name", "Student ID"], ["Ali", "7"]])).toEqual([{ line: 2, name: "Ali", number: "7" }]);
    expect(readStudentList([["a", "b"], ["c", "d"]])).toBe("no_columns");
    expect(readStudentList([["الاسم", "الرقم"]])).toBe("empty");
  });

  it("matches the list to the class by number, then by loose name", () => {
    const students = [
      { id: "s1", displayName: "أحمد علي", externalRef: "20341" },
      { id: "s2", displayName: "فاطمة", externalRef: null },
      { id: "s3", displayName: "يوسف", externalRef: null },
      { id: "s4", displayName: "مريم", externalRef: null },
    ];
    const plan = planAccounts(
      [
        { line: 2, name: "اسم آخر", number: "٢٠٣٤١" },
        { line: 3, name: "فاطِمة ", number: "20350" },
        { line: 4, name: "يوسف", number: "" },
        { line: 5, name: "غريب", number: "1" },
        { line: 6, name: "مريم", number: "9" },
        { line: 7, name: "فاطمة", number: "20351" },
        { line: 8, name: "خالد", number: "a b!" },
      ],
      students,
      (id) => id === "s4",
    );
    expect(plan.create).toEqual([
      { studentId: "s1", studentNumber: "20341", displayName: "أحمد علي", line: 2 },
      { studentId: "s2", studentNumber: "20350", displayName: "فاطمة", line: 3 },
    ]);
    expect(plan.skipped.map((row) => [row.line, row.issue])).toEqual([
      [4, "no_number"],
      [5, "not_in_class"],
      [6, "has_account"],
      [7, "repeated"],
      [8, "bad_number"],
    ]);
    expect(plan.missing).toEqual(["يوسف"]);
  });

  it("turns a user name into the reserved sign-in address; emails stay", () => {
    expect(signInAddress(" 20341.3FA2 ")).toBe("20341.3fa2@student.siraj.invalid");
    expect(signInAddress("t@school.ae")).toBe("t@school.ae");
    expect(normaliseNumber("۲۰ ۳")).toBe("203");
    expect(batches([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });
  it("maps a grade to its reading stage", () => {
    expect([1, 3, 4, 5, 6, 7, 8, 9, 10, 12].map(stageOfGrade)).toEqual(["1-3", "1-3", "4-5", "4-5", "6-7", "6-7", "8-9", "8-9", "10-12", "10-12"]);
    expect(stageOfGrade(null)).toBeNull();
    expect(stageOfGrade(0)).toBeNull();
  });

  it("puts the library on shelves in a fixed order, skipping empty shelves", () => {
    const texts = [
      { id: "b", genre: "book" as const },
      { id: "s1", genre: "story" as const },
      { id: "p", genre: "poem" as const },
      { id: "s2", genre: "story" as const },
    ];
    expect(shelves(texts).map((shelf) => [shelf.genre, shelf.texts.map((t) => t.id)])).toEqual([
      ["story", ["s1", "s2"]],
      ["poem", ["p"]],
      ["book", ["b"]],
    ]);
  });

  it("finds the chapter a page belongs to", () => {
    const pages = [
      { ordinal: 1, heading: "الأول" },
      { ordinal: 2, heading: null },
      { ordinal: 3, heading: "الثاني" },
      { ordinal: 4, heading: null },
    ];
    expect([1, 2, 3, 4].map((page) => chapterAt(pages, page))).toEqual(["الأول", "الأول", "الثاني", "الثاني"]);
    expect(chapterAt([{ ordinal: 1, heading: null }], 1)).toBeNull();
  });
  it("builds the class dashboard over the enrolled students", () => {
    const text = { id: "t", title: "نص", summary: null, stage: "4-5" as const, genre: "story" as const, theme: null, subtitle: null, coverPath: null, pageCount: 3 };
    const p = (studentId: string, furthestPage: number, done: boolean) => ({
      studentId, currentPage: furthestPage, furthestPage, completedAt: done ? "2026-12-27" : null, lastReadAt: "2026-12-27",
    });
    const a = (id: string, progress: ReturnType<typeof p>[], archivedAt: string | null = null) => ({
      id, workspaceId: "w", classId: "c", text, dueOn: null, note: null, createdAt: "", archivedAt, progress,
    });
    const stats = classStats(
      ["s1", "s2", "s3"],
      [a("a1", [p("s1", 3, true), p("s2", 1, false)]), a("a2", []), a("old", [p("s3", 3, true)], "2026-12-01")],
      [
        { studentId: "s1", mustChangePassword: false, disabledAt: null },
        { studentId: "s2", mustChangePassword: true, disabledAt: null },
        { studentId: "gone", mustChangePassword: false, disabledAt: null },
      ],
      [{ progress: p("s2", 6, true) }],
    );
    expect([stats.students, stats.withAccounts, stats.active, stats.liveAssignments, stats.completion]).toEqual([3, 2, 1, 2, 17]);
    expect([stats.readers, stats.pages]).toEqual([2, 10]);
    expect(stats.top).toEqual([
      { studentId: "s2", pages: 7, completed: 1 },
      { studentId: "s1", pages: 3, completed: 1 },
    ]);
    expect(stats.perAssignment.map((row) => row.summary.completed)).toEqual([1, 0]);
    expect(classStats([], [], [], []).completion).toBeNull();
  });
});
