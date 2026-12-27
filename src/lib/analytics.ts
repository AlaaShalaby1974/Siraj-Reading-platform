/**
 * Siraj's reports: pure functions over reading events (each page a student opened, logged by the
 * database). They measure reading activity and completion only — never a performance level.
 */
import type { SirajGenre } from "./domain";

export type ReadingEvent = {
  studentId: string;
  textId: string;
  assignmentId: string | null;
  page: number;
  newPage: boolean;
  /** "YYYY-MM-DD", the UAE day. */
  readOn: string;
  backfilled: boolean;
};

export type Period = "7" | "30" | "90" | "all";

const DAY = 86_400_000;
const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const fromDay = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, days: number) => toDay(fromDay(day) + days * DAY);
export const daysBetween = (from: string, to: string) => Math.round((fromDay(to) - fromDay(from)) / DAY) + 1;

/** The days a period covers (inclusive), ending today, and the period of equal length before it.
 *  "all" starts at the first event (or today) and has no previous period. */
export function periodRange(
  period: Period,
  today: string,
  firstEvent: string | null,
): { from: string; to: string; prevFrom: string | null; prevTo: string | null } {
  if (period === "all") {
    const from = firstEvent && firstEvent < today ? firstEvent : today;
    return { from, to: today, prevFrom: null, prevTo: null };
  }
  const length = Number(period);
  const from = addDays(today, -(length - 1));
  return { from, to: today, prevFrom: addDays(from, -length), prevTo: addDays(from, -1) };
}

export const inRange = (events: readonly ReadingEvent[], from: string | null, to: string | null) =>
  from === null || to === null ? [] : events.filter((event) => event.readOn >= from && event.readOn <= to);

/** Pages reached for the first time: each new page counts once; a backfilled event stands for all
 *  the pages read before the log began. */
export const pagesOf = (events: readonly ReadingEvent[]) =>
  events.reduce((sum, event) => sum + (event.backfilled ? event.page : event.newPage ? 1 : 0), 0);

export const activeStudents = (events: readonly ReadingEvent[]) => new Set(events.map((event) => event.studentId)).size;

/** Distinct (student, day) pairs: the days on which each student read, added up. */
export const studentDays = (events: readonly ReadingEvent[]) =>
  new Set(events.map((event) => `${event.studentId}|${event.readOn}`)).size;

/** Change against the previous period, in percent (null when there is nothing to compare with). */
export function change(now: number, before: number | null): number | null {
  if (before === null) return null;
  // Too little before to compare fairly (e.g. 1 page → 40 pages would read as +3,900%).
  if (before < 3) return now === before ? 0 : null;
  return Math.round(((now - before) / before) * 100);
}

export type Bucket = { label: string; from: string; to: string; pages: number; students: number };

/** The period in buckets: days up to 31 days, otherwise weeks. Weeks end on the last day, so the newest
 *  bucket is a full week and only the oldest may be shorter. */
export function series(events: readonly ReadingEvent[], from: string, to: string, forceStep?: number): Bucket[] {
  const length = daysBetween(from, to);
  const step = forceStep ?? (length <= 31 ? 1 : 7);
  const count = Math.ceil(length / step);
  const buckets: Bucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const end = addDays(to, -i * step);
    const startRaw = addDays(end, -(step - 1));
    const start = startRaw < from ? from : startRaw;
    const slice = inRange(events, start, end);
    buckets.push({ label: start, from: start, to: end, pages: pagesOf(slice), students: activeStudents(slice) });
  }
  return buckets;
}

/** How much each student read on each of the given days: pages opened (a backfilled event counts its pages). */
export function heatmap(
  events: readonly ReadingEvent[],
  studentIds: readonly string[],
  days: readonly string[],
): Map<string, number[]> {
  const grid = new Map(studentIds.map((id) => [id, days.map(() => 0)]));
  const index = new Map(days.map((day, i) => [day, i]));
  for (const event of events) {
    const row = grid.get(event.studentId);
    const column = index.get(event.readOn);
    if (!row || column === undefined) continue;
    row[column] = (row[column] ?? 0) + (event.backfilled ? event.page : 1);
  }
  return grid;
}

export type StudentActivity = { studentId: string; pages: number; days: number; texts: number; lastDay: string | null };

export function byStudent(events: readonly ReadingEvent[], studentIds: readonly string[]): StudentActivity[] {
  return studentIds
    .map((studentId) => {
      const mine = events.filter((event) => event.studentId === studentId);
      return {
        studentId,
        pages: pagesOf(mine),
        days: new Set(mine.map((event) => event.readOn)).size,
        texts: new Set(mine.map((event) => event.textId)).size,
        lastDay: mine.reduce<string | null>((last, event) => (last === null || event.readOn > last ? event.readOn : last), null),
      };
    })
    .sort((a, b) => b.pages - a.pages || b.days - a.days);
}

/** Regularity, not performance: how many students read on 0, 1, 2–3 or 4+ days of the period. */
export function regularity(events: readonly ReadingEvent[], studentIds: readonly string[]) {
  const days = byStudent(events, studentIds).map((row) => row.days);
  return {
    none: days.filter((d) => d === 0).length,
    once: days.filter((d) => d === 1).length,
    some: days.filter((d) => d >= 2 && d <= 3).length,
    regular: days.filter((d) => d >= 4).length,
  };
}

/** Pages read on each shelf, and from assigned vs. free reading. */
export function byShelf(events: readonly ReadingEvent[], genreOf: (textId: string) => SirajGenre | undefined) {
  const shelves = new Map<SirajGenre, { pages: number; readers: Set<string> }>();
  let assigned = 0;
  let free = 0;
  for (const event of events) {
    const pages = event.backfilled ? event.page : event.newPage ? 1 : 0;
    if (event.assignmentId) assigned += pages;
    else free += pages;
    const genre = genreOf(event.textId);
    if (!genre) continue;
    const row = shelves.get(genre) ?? { pages: 0, readers: new Set<string>() };
    row.pages += pages;
    row.readers.add(event.studentId);
    shelves.set(genre, row);
  }
  return {
    shelves: [...shelves.entries()].map(([genre, row]) => ({ genre, pages: row.pages, readers: row.readers.size })),
    assigned,
    free,
  };
}

/** The texts read most in the period: readers and pages. */
export function topTexts(events: readonly ReadingEvent[], limit = 5) {
  const texts = new Map<string, { pages: number; readers: Set<string> }>();
  for (const event of events) {
    const row = texts.get(event.textId) ?? { pages: 0, readers: new Set<string>() };
    row.pages += event.backfilled ? event.page : event.newPage ? 1 : 0;
    row.readers.add(event.studentId);
    texts.set(event.textId, row);
  }
  return [...texts.entries()]
    .map(([textId, row]) => ({ textId, pages: row.pages, readers: row.readers.size }))
    .sort((a, b) => b.readers - a.readers || b.pages - a.pages)
    .slice(0, limit);
}
