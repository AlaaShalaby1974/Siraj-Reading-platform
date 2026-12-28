/** Turns a database or sign-in error into one Arabic sentence. */
import type { Messages } from "./messages";

const read = (error: unknown, key: "code" | "message"): string | null => {
  if (typeof error !== "object" || error === null || !(key in error)) return null;
  const value = (error as Record<string, unknown>)[key];
  return typeof value === "string" && value !== "" ? value : null;
};

export function describeError(error: unknown, m: Messages["errors"]): string {
  const code = read(error, "code");
  const message = read(error, "message");
  const byCode: Record<string, string> = m.byCode;
  const known = message ? m.byMessage.find(([fragment]) => message.includes(fragment)) : undefined;
  if (known) return known[1];
  const friendly = (code !== null ? byCode[code] : undefined) ?? m.generic;
  return message ? `${friendly} ${m.databaseSays(message)}` : friendly;
}
