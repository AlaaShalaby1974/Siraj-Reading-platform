import { describe, expect, it } from "vitest";
import type { ReadingEvent } from "@/lib/analytics";
import { followUps, insights, toneOf } from "@/lib/insights";

const text = { id: "t", title: "النخلة", summary: null, stage: "4-5" as const, genre: "story" as const, theme: null, subtitle: null, coverPath: null, pageCount: 3 };
const p = (studentId: string, done: boolean) => ({ studentId, currentPage: 3, furthestPage: 3, completedAt: done ? "x" : null, lastReadAt: "x" });
const a = (id: string, dueOn: string | null, progress: ReturnType<typeof p>[]) => ({
  id, workspaceId: "w", classId: "c", text: { ...text, title: id }, dueOn, note: null, createdAt: "", archivedAt: null, progress,
});
const e = (studentId: string, readOn: string, newPage = true): ReadingEvent => ({
  studentId, textId: "t", assignmentId: null, page: 1, newPage, readOn, backfilled: false,
});

describe("insights", () => {
  const today = "2026-12-27";
  const ids = ["s1", "s2", "s3", "s4"];
  const accounts = [
    { studentId: "s1", mustChangePassword: false, disabledAt: null },
    { studentId: "s2", mustChangePassword: false, disabledAt: null },
    { studentId: "s3", mustChangePassword: true, disabledAt: null },
  ];
  const assignments = [a("متأخر", "2026-12-20", [p("s1", true)]), a("قريب", "2026-12-29", [p("s1", true), p("s2", false)]), a("منجز", null, ids.map((id) => p(id, true)))];
  const events = [e("s1", "2026-12-26"), e("s1", "2026-12-25"), e("s1", "2026-12-24"), e("s1", "2026-12-23"), e("s2", "2026-12-10"), e("s2", "2026-12-15"), e("s2", "2026-12-16"), e("s2", "2026-12-17")];

  it("says what needs attention first, then what goes well", () => {
    const list = insights({ studentIds: ids, accounts, assignments, events, range: { from: "2026-12-21", to: today, prevFrom: "2026-12-14", prevTo: "2026-12-20" }, today });
    expect(list.map((row) => row.kind)).toEqual(["overdue", "inactive", "due_soon", "activity_up", "waiting_accounts", "no_accounts", "all_done", "regular"]);
    expect(list[0]).toEqual({ kind: "overdue", title: "متأخر", notDone: 3 });
    expect(list[1]).toEqual({ kind: "inactive", count: 1, days: 7 });
    expect(list[2]).toEqual({ kind: "due_soon", title: "قريب", days: 2, notDone: 3 });
    expect(list[3]).toEqual({ kind: "activity_up", percent: 33 });
    expect(list.map(toneOf)).toEqual(["act", "act", "watch", "good", "watch", "watch", "good", "good"]);
  });

  it("lists the students to follow up, most reasons first", () => {
    const rows = followUps({ studentIds: ids, accounts, assignments, events, today });
    expect(rows.map((row) => [row.studentId, row.reasons.map((r) => r.kind)])).toEqual([
      ["s2", ["inactive", "overdue"]],
      ["s3", ["never_signed_in", "overdue"]],
      ["s4", ["no_account", "overdue"]],
    ]);
    expect(rows[0]!.reasons[0]).toEqual({ kind: "inactive", days: 10 });
  });
});
