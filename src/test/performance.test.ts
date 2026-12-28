import { describe, expect, it } from "vitest";
import { byDomain, domainOf, levelCounts, meetsPercent, studentLevels, weeklyTrend } from "../lib/performance";
import type { ClassReview } from "../lib/performance";

const r = (studentId: string, level: 1 | 2 | 3 | 4, skill: string, reviewedAt = "2026-12-20T10:00:00Z"): ClassReview => ({
  assignmentId: "a",
  studentId,
  ordinal: 1,
  level,
  reviewedAt,
  skill,
});

describe("class performance from teacher reviews", () => {
  const reviews = [r("s1", 4, "الفكرة الرئيسة"), r("s1", 3, "التفسير"), r("s2", 1, "التفسير"), r("s2", 2, "التفكير النقدي", "2026-12-27T09:00:00Z")];
  it("counts answers that meet or exceed", () => {
    expect(meetsPercent(reviews)).toBe(50);
    expect(meetsPercent([])).toBeNull();
  });
  it("groups skills into the five domains", () => {
    expect(domainOf("رأي مدعوم")).toBe("writing");
    expect(domainOf("مهارة غير معروفة")).toBeNull();
    const rows = byDomain(reviews);
    expect(rows.find((row) => row.domain === "comprehension")?.percent).toBe(100);
    expect(rows.find((row) => row.domain === "analysis")?.percent).toBe(50);
    expect(rows.find((row) => row.domain === "language")?.percent).toBeNull();
  });
  it("gives each student a level and a weakest domain", () => {
    const levels = studentLevels(reviews, ["s1", "s2", "s3"]);
    expect(levels.map((row) => row.level)).toEqual([4, 2, null]);
    expect(levels[1]?.weakest).toBe("analysis");
    expect(levelCounts(levels)).toEqual({ 4: 1, 3: 0, 2: 1, 1: 0, none: 1 });
  });
  it("draws weekly points only where there are reviews", () => {
    expect(weeklyTrend(reviews, "2026-12-15", "2026-12-31")).toEqual([
      { from: "2026-12-15", percent: 67 },
      { from: "2026-12-22", percent: 0 },
    ]);
  });
});
