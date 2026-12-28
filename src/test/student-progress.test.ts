import { describe, expect, it } from "vitest";
import { badges, challengeHistory, comprehensionPercent, readerRank, readingPoints, tipOfDay, weekOf, weeklyChallenge } from "../lib/student-progress";

describe("student progress", () => {
  it("adds reading points", () => {
    expect(readingPoints({ newPages: 12, finished: 2, answers: 8 })).toBe(120 + 100 + 160);
  });
  it("gives the reader's rank and progress to the next", () => {
    expect(readerRank(0)).toEqual({ rank: 1, floor: 0, next: 100, progress: 0 });
    expect(readerRank(450)).toEqual({ rank: 3, floor: 300, next: 600, progress: 50 });
    expect(readerRank(5000).next).toBeNull();
  });
  it("uses the Sunday-to-Saturday week", () => {
    expect(weekOf("2026-12-28")).toEqual({ from: "2026-12-27", to: "2027-01-02" });
  });
  it("counts the weekly challenge in the UAE day", () => {
    const finished = [
      { textId: "a", theme: null, completedAt: "2026-12-27T05:00:00Z" },
      { textId: "b", theme: null, completedAt: "2026-12-26T21:00:00Z" }, // 27 Dec in Dubai
      { textId: "c", theme: null, completedAt: "2026-12-20T10:00:00Z" },
    ];
    expect(weeklyChallenge(finished, "2026-12-28")).toMatchObject({ done: 2, target: 3, met: false });
    expect(challengeHistory(finished, "2026-12-28", 2).map((week) => week.done)).toEqual([2, 1]);
  });
  it("earns badges from real activity", () => {
    const finished = ["adventure", "identity", "environment"].map((theme, i) => ({
      textId: String(i),
      theme: theme as "adventure",
      completedAt: "2026-12-28T08:00:00Z",
    }));
    const got = badges({ finished, readingDays: 2, answeredAssignments: 1, today: "2026-12-28" });
    expect(got.filter((row) => row.earned).map((row) => row.badge)).toEqual(["first", "challenge", "explorer"]);
    expect(got.find((row) => row.badge === "active")).toMatchObject({ have: 2, need: 5 });
  });
  it("reads comprehension only from levels given", () => {
    expect(comprehensionPercent([])).toBeNull();
    expect(comprehensionPercent([1, 3, 4, 2])).toBe(50);
    expect(tipOfDay(["a", "b"], "2026-01-02")).toBe("b");
  });
});
