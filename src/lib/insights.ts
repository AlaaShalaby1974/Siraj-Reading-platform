/**
 * Insights, recommendations and the students who need follow-up — derived from reading activity,
 * accounts and assignments only. Nothing here judges performance or comprehension.
 */
import type { ReadingEvent } from "./analytics";
import { addDays, change, daysBetween, inRange, pagesOf } from "./analytics";
import type { SirajAssignment } from "./domain";
import { progressOf, readingStatus } from "./siraj";

export type Insight =
  | { kind: "activity_up" | "activity_down"; percent: number }
  | { kind: "inactive"; count: number; days: number }
  | { kind: "due_soon"; title: string; days: number; notDone: number }
  | { kind: "overdue"; title: string; notDone: number }
  | { kind: "waiting_accounts"; count: number }
  | { kind: "no_accounts"; count: number }
  | { kind: "all_done"; title: string }
  | { kind: "regular"; count: number };

export type Tone = "good" | "watch" | "act";
export const toneOf = (insight: Insight): Tone =>
  insight.kind === "activity_up" || insight.kind === "all_done" || insight.kind === "regular"
    ? "good"
    : insight.kind === "overdue" || insight.kind === "inactive"
      ? "act"
      : "watch";

export type FollowUpReason =
  | { kind: "never_signed_in" }
  | { kind: "no_account" }
  | { kind: "inactive"; days: number | null }
  | { kind: "overdue"; title: string };

export type FollowUp = { studentId: string; reasons: FollowUpReason[] };

type Account = { studentId: string; mustChangePassword: boolean; disabledAt: string | null };

/** The last day each student read (any event), or null. */
function lastDays(events: readonly ReadingEvent[]) {
  const last = new Map<string, string>();
  for (const event of events) {
    const seen = last.get(event.studentId);
    if (!seen || event.readOn > seen) last.set(event.studentId, event.readOn);
  }
  return last;
}

const notDoneOf = (assignment: SirajAssignment, studentIds: readonly string[]) =>
  studentIds.filter((id) => readingStatus(progressOf(assignment, id)) !== "completed").length;

/** What the class page says in words, most urgent first. */
export function insights(input: {
  studentIds: readonly string[];
  accounts: readonly Account[];
  assignments: readonly SirajAssignment[];
  events: readonly ReadingEvent[];
  range: { from: string; to: string; prevFrom: string | null; prevTo: string | null };
  today: string;
  inactiveDays?: number;
}): Insight[] {
  const { studentIds, accounts, assignments, events, range, today } = input;
  const quiet = input.inactiveDays ?? 7;
  const out: Insight[] = [];
  const live = assignments.filter((item) => item.archivedAt === null);
  const open = accounts.filter((row) => row.disabledAt === null && studentIds.includes(row.studentId));

  for (const item of live) {
    if (!item.dueOn) continue;
    const notDone = notDoneOf(item, studentIds);
    if (item.dueOn < today && notDone > 0) out.push({ kind: "overdue", title: item.text.title, notDone });
  }
  const last = lastDays(events);
  const signedIn = open.filter((row) => !row.mustChangePassword).map((row) => row.studentId);
  const inactive = signedIn.filter((id) => {
    const day = last.get(id);
    return !day || day <= addDays(today, -quiet);
  }).length;
  if (inactive > 0) out.push({ kind: "inactive", count: inactive, days: quiet });
  for (const item of live) {
    if (!item.dueOn || item.dueOn < today) continue;
    const days = daysBetween(today, item.dueOn) - 1;
    const notDone = notDoneOf(item, studentIds);
    if (days <= 3 && notDone > 0) out.push({ kind: "due_soon", title: item.text.title, days, notDone });
  }
  if (range.prevFrom && range.prevTo) {
    const percent = change(pagesOf(inRange(events, range.from, range.to)), pagesOf(inRange(events, range.prevFrom, range.prevTo)));
    if (percent !== null && percent >= 15) out.push({ kind: "activity_up", percent });
    if (percent !== null && percent <= -15) out.push({ kind: "activity_down", percent: Math.abs(percent) });
  }
  const waiting = open.length - signedIn.length;
  if (waiting > 0) out.push({ kind: "waiting_accounts", count: waiting });
  const without = studentIds.length - open.length;
  if (without > 0) out.push({ kind: "no_accounts", count: without });
  for (const item of live) {
    if (studentIds.length > 0 && notDoneOf(item, studentIds) === 0) out.push({ kind: "all_done", title: item.text.title });
  }
  const now = inRange(events, range.from, range.to);
  const regular = studentIds.filter((id) => new Set(now.filter((e) => e.studentId === id).map((e) => e.readOn)).size >= 4).length;
  if (regular > 0) out.push({ kind: "regular", count: regular });
  return out;
}

/** Students to follow up, with why: no account, never signed in, not reading lately, overdue work. */
export function followUps(input: {
  studentIds: readonly string[];
  accounts: readonly Account[];
  assignments: readonly SirajAssignment[];
  events: readonly ReadingEvent[];
  today: string;
  inactiveDays?: number;
}): FollowUp[] {
  const quiet = input.inactiveDays ?? 7;
  const last = lastDays(input.events);
  const overdue = input.assignments.filter((item) => item.archivedAt === null && item.dueOn !== null && item.dueOn < input.today);
  return input.studentIds
    .map((studentId) => {
      const reasons: FollowUpReason[] = [];
      const account = input.accounts.find((row) => row.studentId === studentId && row.disabledAt === null);
      if (!account) reasons.push({ kind: "no_account" });
      else if (account.mustChangePassword) reasons.push({ kind: "never_signed_in" });
      else {
        const day = last.get(studentId);
        if (!day) reasons.push({ kind: "inactive", days: null });
        else if (day <= addDays(input.today, -quiet)) reasons.push({ kind: "inactive", days: daysBetween(day, input.today) - 1 });
      }
      for (const item of overdue) {
        if (readingStatus(progressOf(item, studentId)) !== "completed") reasons.push({ kind: "overdue", title: item.text.title });
      }
      return { studentId, reasons };
    })
    .filter((row) => row.reasons.length > 0)
    .sort((a, b) => weight(b) - weight(a));
}

const weight = (row: FollowUp) =>
  row.reasons.reduce((sum, reason) => sum + (reason.kind === "overdue" ? 3 : reason.kind === "inactive" ? 2 : 1), 0);
