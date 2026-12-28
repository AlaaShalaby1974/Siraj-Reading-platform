/**
 * Comprehension performance of a class, from the teacher's reviews only (siraj_answer_reviews: level 1–4
 * per answer). Claude's proposals never count here, and reading activity is never turned into a level.
 */
import type { ReviewLevel } from "./domain";

export type ClassReview = {
  assignmentId: string;
  studentId: string;
  ordinal: number;
  level: ReviewLevel;
  reviewedAt: string;
  /** The question's skill as written on the question, e.g. "الفكرة الرئيسة". */
  skill: string | null;
  /** The question's domain as the platform editor set it (step 22); else read from the skill. */
  domain?: Domain | null;
};

export const DOMAINS = ["comprehension", "analysis", "critical", "writing", "language"] as const;
export type Domain = (typeof DOMAINS)[number];
export const isDomain = (value: unknown): value is Domain => DOMAINS.includes(value as Domain);

/** The skills' usual domains: used for questions that have no domain set, and to suggest one in the
 *  editor. A skill not listed here is left out of the domain bars. */
const SKILL_DOMAIN: Record<string, Domain> = {
  "فهم مباشر": "comprehension",
  "تحديد التفاصيل": "comprehension",
  "الفكرة الرئيسة": "comprehension",
  "التفسير": "analysis",
  "التفسير الرمزي": "analysis",
  "المعنى الضمني": "analysis",
  "استنتاج": "analysis",
  "الاستدلال": "analysis",
  "سبب ونتيجة": "analysis",
  "تحليل التحول": "analysis",
  "المقارنة": "analysis",
  "دمج الأدلة": "analysis",
  "التفكير النقدي": "critical",
  "التقويم": "critical",
  "التقويم الأخلاقي": "critical",
  "تحليل وجهات النظر": "critical",
  "رأي مدعوم": "writing",
  "التعبير": "writing",
  "التعبير الكتابي": "writing",
  "الوعي اللغوي": "language",
  "التحليل البنيوي": "language",
  "المفردات": "language",
};

export const domainOf = (skill: string | null): Domain | null => (skill ? SKILL_DOMAIN[skill.trim()] ?? null : null);
const domainOfReview = (row: ClassReview): Domain | null => row.domain ?? domainOf(row.skill);

/** Share of answers the teacher judged "meets" or "exceeds" (level 3 or 4), as a whole percent. */
export function meetsPercent(reviews: readonly ClassReview[]): number | null {
  if (reviews.length === 0) return null;
  return Math.round((reviews.filter((row) => row.level >= 3).length / reviews.length) * 100);
}

export function byDomain(reviews: readonly ClassReview[]): { domain: Domain; percent: number | null; count: number }[] {
  return DOMAINS.map((domain) => {
    const mine = reviews.filter((row) => domainOfReview(row) === domain);
    return { domain, percent: meetsPercent(mine), count: mine.length };
  });
}

/** Weekly points (from `from`), only weeks that have reviews. */
export function weeklyTrend(reviews: readonly ClassReview[], from: string, to: string): { from: string; percent: number }[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T23:59:59Z`);
  const weeks = new Map<number, ClassReview[]>();
  for (const row of reviews) {
    const at = Date.parse(row.reviewedAt);
    if (Number.isNaN(at) || at < start || at > end) continue;
    const week = Math.floor((at - start) / (7 * 86_400_000));
    weeks.set(week, [...(weeks.get(week) ?? []), row]);
  }
  return [...weeks.entries()]
    .sort(([a], [b]) => a - b)
    .map(([week, rows]) => ({
      from: new Date(start + week * 7 * 86_400_000).toISOString().slice(0, 10),
      percent: meetsPercent(rows) ?? 0,
    }));
}

/** Each student's level: the rounded mean of the teacher's levels on their answers. */
export function studentLevels(reviews: readonly ClassReview[], studentIds: readonly string[]) {
  return studentIds.map((studentId) => {
    const mine = reviews.filter((row) => row.studentId === studentId);
    if (mine.length === 0) return { studentId, level: null, weakest: null as Domain | null, count: 0 };
    const mean = mine.reduce((sum, row) => sum + row.level, 0) / mine.length;
    const domains = byDomain(mine).filter((row) => row.percent !== null);
    const weakest = domains.length === 0 ? null : domains.reduce((low, row) => ((row.percent ?? 100) < (low.percent ?? 100) ? row : low)).domain;
    return { studentId, level: Math.min(4, Math.max(1, Math.round(mean))) as ReviewLevel, weakest, count: mine.length };
  });
}

export function levelCounts(levels: ReturnType<typeof studentLevels>) {
  const count = (level: ReviewLevel) => levels.filter((row) => row.level === level).length;
  return { 4: count(4), 3: count(3), 2: count(2), 1: count(1), none: levels.filter((row) => row.level === null).length };
}

const domainOfRow = (row: ClassReview): Domain | null => row.domain ?? domainOf(row.skill);

/** Each student's mean teacher level in each domain (null where they have no reviewed answer there). */
export function studentDomainMeans(reviews: readonly ClassReview[], studentIds: readonly string[]) {
  return studentIds.map((studentId) => {
    const mine = reviews.filter((row) => row.studentId === studentId);
    const means = Object.fromEntries(
      DOMAINS.map((domain) => {
        const rows = mine.filter((row) => domainOfRow(row) === domain);
        return [domain, rows.length === 0 ? null : rows.reduce((sum, row) => sum + row.level, 0) / rows.length];
      }),
    ) as Record<Domain, number | null>;
    return { studentId, means, count: mine.length };
  });
}

/** How the teacher's levels fall in each domain. */
export function domainLevelCounts(reviews: readonly ClassReview[]) {
  return DOMAINS.map((domain) => {
    const rows = reviews.filter((row) => domainOfRow(row) === domain);
    const count = (level: ReviewLevel) => rows.filter((row) => row.level === level).length;
    return { domain, total: rows.length, levels: { 4: count(4), 3: count(3), 2: count(2), 1: count(1) } };
  });
}

/** Support groups: per domain, the students whose mean there is below "meets" (under 2.5). */
export function supportGroups(means: ReturnType<typeof studentDomainMeans>) {
  return DOMAINS.map((domain) => ({
    domain,
    studentIds: means.filter((row) => row.means[domain] !== null && (row.means[domain] ?? 4) < 2.5).map((row) => row.studentId),
  })).filter((group) => group.studentIds.length > 0);
}
