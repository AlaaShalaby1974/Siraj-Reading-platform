/**
 * A student's own progress, from real records only: reading points and the reader's rank (reading
 * activity, never a performance level), the weekly challenge, badges, and the comprehension level from
 * the teacher's released reviews (the only performance figure a student sees).
 */
import type { ReadingEvent } from "./analytics";
import type { ReviewLevel, SirajTheme } from "./domain";

export type FinishedText = { textId: string; theme: SirajTheme | null; completedAt: string };

/** Points: 10 per page read for the first time, 50 per text finished, 20 per comprehension answer. */
export const POINTS = { page: 10, finished: 50, answer: 20 } as const;

export function readingPoints(input: { newPages: number; finished: number; answers: number }): number {
  return input.newPages * POINTS.page + input.finished * POINTS.finished + input.answers * POINTS.answer;
}

/** Reader ranks by points (reading activity). */
export const RANK_FLOORS = [0, 100, 300, 600, 1000, 1500, 2200, 3000] as const;

export function readerRank(points: number): { rank: number; floor: number; next: number | null; progress: number } {
  let rank = 1;
  RANK_FLOORS.forEach((floor, index) => {
    if (points >= floor) rank = index + 1;
  });
  const floor = RANK_FLOORS[rank - 1] ?? 0;
  const next = RANK_FLOORS[rank] ?? null;
  return { rank, floor, next, progress: next === null ? 100 : Math.round(((points - floor) / (next - floor)) * 100) };
}

/** The UAE week (Sunday to Saturday) holding `day` ("YYYY-MM-DD"): its first and last day. */
export function weekOf(day: string): { from: string; to: string } {
  const date = new Date(`${day}T00:00:00Z`);
  const start = new Date(date.getTime() - date.getUTCDay() * 86_400_000);
  const end = new Date(start.getTime() + 6 * 86_400_000);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date(iso));

/** The weekly challenge: finish 3 texts in the week. */
export const WEEKLY_TARGET = 3;

export function weeklyChallenge(finished: readonly FinishedText[], today: string) {
  const week = weekOf(today);
  const done = finished.filter((row) => {
    const day = dayOf(row.completedAt);
    return day >= week.from && day <= week.to;
  }).length;
  return { ...week, done: Math.min(done, WEEKLY_TARGET), target: WEEKLY_TARGET, met: done >= WEEKLY_TARGET };
}

/** Past weeks (newest first) with how many texts were finished in each, back to the first finished one. */
export function challengeHistory(finished: readonly FinishedText[], today: string, weeks = 6) {
  const out: { from: string; to: string; done: number; met: boolean }[] = [];
  let cursor = weekOf(today).from;
  for (let i = 0; i < weeks; i += 1) {
    const week = weekOf(cursor);
    const done = finished.filter((row) => {
      const day = dayOf(row.completedAt);
      return day >= week.from && day <= week.to;
    }).length;
    out.push({ ...week, done, met: done >= WEEKLY_TARGET });
    cursor = new Date(Date.parse(`${week.from}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  }
  return out;
}

export const BADGES = ["first", "active", "challenge", "explorer", "answers", "bookworm"] as const;
export type Badge = (typeof BADGES)[number];

/** Which badges are earned, each with its progress toward the goal. */
export function badges(input: {
  finished: readonly FinishedText[];
  readingDays: number;
  answeredAssignments: number;
  today: string;
}) {
  const themes = new Set(input.finished.flatMap((row) => (row.theme ? [row.theme] : []))).size;
  const anyWeekMet = challengeHistory(input.finished, input.today, 52).some((week) => week.met);
  const goal: Record<Badge, { have: number; need: number }> = {
    first: { have: input.finished.length, need: 1 },
    active: { have: input.readingDays, need: 5 },
    challenge: { have: anyWeekMet ? 1 : 0, need: 1 },
    explorer: { have: themes, need: 3 },
    answers: { have: input.answeredAssignments, need: 3 },
    bookworm: { have: input.finished.length, need: 10 },
  };
  return BADGES.map((badge) => ({
    badge,
    have: Math.min(goal[badge].have, goal[badge].need),
    need: goal[badge].need,
    earned: goal[badge].have >= goal[badge].need,
  }));
}

/** Distinct reading days and first-time pages of one student. */
export function activityOf(events: readonly ReadingEvent[]) {
  return { readingDays: new Set(events.map((row) => row.readOn)).size, newPages: events.filter((row) => row.newPage).length };
}

/** Released teacher reviews: share at "meets" or above, as a whole percent. */
export function comprehensionPercent(levels: readonly ReviewLevel[]): number | null {
  if (levels.length === 0) return null;
  return Math.round((levels.filter((level) => level >= 3).length / levels.length) * 100);
}

/** A reading tip per day of the year. */
export function tipOfDay<T>(tips: readonly T[], today: string): T | undefined {
  const date = new Date(`${today}T00:00:00Z`);
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = Math.floor((date.getTime() - start) / 86_400_000);
  return tips[day % tips.length];
}
