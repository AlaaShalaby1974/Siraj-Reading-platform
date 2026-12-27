import { describe, expect, it } from "vitest";
import {
  activeStudents,
  byShelf,
  byStudent,
  change,
  heatmap,
  pagesOf,
  periodRange,
  regularity,
  series,
  studentDays,
  topTexts,
} from "@/lib/analytics";
import type { ReadingEvent } from "@/lib/analytics";

const e = (studentId: string, readOn: string, page: number, newPage = true, extra: Partial<ReadingEvent> = {}): ReadingEvent => ({
  studentId, textId: "t1", assignmentId: null, page, newPage, readOn, backfilled: false, ...extra,
});

describe("Siraj reports", () => {
  const events = [
    e("s1", "2026-12-20", 1),
    e("s1", "2026-12-20", 2),
    e("s1", "2026-12-20", 1, false),
    e("s1", "2026-12-26", 3),
    e("s2", "2026-12-26", 6, true, { backfilled: true, textId: "t2", assignmentId: "a" }),
  ];

  it("ranges: a period ending today and the one before it; all time from the first event", () => {
    expect(periodRange("7", "2026-12-27", null)).toEqual({ from: "2026-12-21", to: "2026-12-27", prevFrom: "2026-12-14", prevTo: "2026-12-20" });
    expect(periodRange("all", "2026-12-27", "2026-12-01")).toEqual({ from: "2026-12-01", to: "2026-12-27", prevFrom: null, prevTo: null });
  });

  it("counts new pages once, backfilled events as their pages, revisits not at all", () => {
    expect(pagesOf(events)).toBe(9);
    expect(activeStudents(events)).toBe(2);
    expect(studentDays(events)).toBe(3);
  });

  it("compares with the previous period", () => {
    expect([change(15, 10), change(5, 10), change(0, 0), change(3, 0), change(40, 1), change(3, null)]).toEqual([50, -50, 0, null, null, null]);
  });

  it("buckets by day up to a month, by week beyond", () => {
    const daily = series(events, "2026-12-20", "2026-12-26");
    expect(daily.map((b) => b.pages)).toEqual([2, 0, 0, 0, 0, 0, 7]);
    expect(daily.map((b) => b.students)).toEqual([1, 0, 0, 0, 0, 0, 2]);
    const weekly = series(events, "2026-11-01", "2026-12-27");
    expect(weekly.length).toBe(9);
    expect(weekly.reduce((sum, b) => sum + b.pages, 0)).toBe(9);
  });

  it("builds the activity grid, per student and per day", () => {
    const grid = heatmap(events, ["s1", "s2"], ["2026-12-20", "2026-12-26"]);
    expect(grid.get("s1")).toEqual([3, 1]);
    expect(grid.get("s2")).toEqual([0, 6]);
  });

  it("ranks students, measures regularity, splits shelves and finds the texts read most", () => {
    expect(byStudent(events, ["s1", "s2", "s3"]).map((r) => [r.studentId, r.pages, r.days])).toEqual([
      ["s2", 6, 1], ["s1", 3, 2], ["s3", 0, 0],
    ]);
    expect(regularity(events, ["s1", "s2", "s3"])).toEqual({ none: 1, once: 1, some: 1, regular: 0 });
    const shelves = byShelf(events, (id) => (id === "t1" ? "story" : "book"));
    expect(shelves.assigned).toBe(6);
    expect(shelves.free).toBe(3);
    expect(shelves.shelves).toEqual([{ genre: "story", pages: 3, readers: 1 }, { genre: "book", pages: 6, readers: 1 }]);
    expect(topTexts(events)).toEqual([{ textId: "t2", pages: 6, readers: 1 }, { textId: "t1", pages: 3, readers: 1 }]);
  });
});
