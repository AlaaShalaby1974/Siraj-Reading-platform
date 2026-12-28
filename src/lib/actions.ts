/** Every write Siraj makes. The database checks each one again (roles, the student-data gate). */
import type { ReviewLevel, SirajAiReview, StudentCredential } from "./domain";
import { batches, signInAddress } from "./siraj";
import { supabase } from "./supabase";

function done(result: { error: unknown }): void {
  if (result.error) throw result.error;
}

const blankToNull = (text: string): string | null => (text.trim() === "" ? null : text.trim());

export async function signIn(input: { login: string; password: string }): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: signInAddress(input.login), password: input.password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/* ---------- Siraj ---------- */

async function invokeAccounts(body: Record<string, unknown>): Promise<{
  accounts: StudentCredential[];
  failures: { studentId: string; code: string }[];
}> {
  const result = await supabase.functions.invoke("siraj-accounts", { body });
  if (!result.error) {
    const data = result.data as { accounts?: StudentCredential[]; failures?: { studentId: string; code: string }[] };
    return { accounts: data.accounts ?? [], failures: data.failures ?? [] };
  }
  let code = "server_error";
  const context = (result.error as { context?: unknown }).context;
  if (context instanceof Response) {
    try {
      const found = ((await context.json()) as { code?: unknown })?.code;
      if (typeof found === "string") code = found;
    } catch {
      // Not JSON: keep the general code.
    }
  } else if ((result.error as { name?: string }).name === "FunctionsFetchError") {
    code = "unreachable";
  }
  throw { code: `siraj.${code}`, message: "" };
}

/** Creates Siraj accounts (user name from the student number + temporary password) for students the
 *  caller manages, in batches of 40; failures of every batch are gathered. */
export async function createStudentAccounts(input: {
  items: { studentId: string; studentNumber: string }[];
}) {
  const accounts: StudentCredential[] = [];
  const failures: { studentId: string; code: string }[] = [];
  for (const batch of batches(input.items)) {
    const result = await invokeAccounts({ action: "create", items: batch });
    accounts.push(...result.accounts);
    failures.push(...result.failures);
  }
  return { accounts, failures };
}

/** A new temporary password for one student. */
export function resetStudentPassword(input: { studentId: string }) {
  return invokeAccounts({ action: "reset", studentId: input.studentId });
}

export async function assignText(input: {
  workspaceId: string;
  classId: string;
  textId: string;
  userId: string;
  dueOn: string;
  note: string;
}): Promise<void> {
  done(
    await supabase
      .from("siraj_assignments")
      .insert({
        workspace_id: input.workspaceId,
        class_id: input.classId,
        text_id: input.textId,
        assigned_by: input.userId,
        due_on: input.dueOn === "" ? null : input.dueOn,
        note: blankToNull(input.note),
      })
      .select("id")
      .single(),
  );
}

export async function archiveAssignment(input: { assignmentId: string }): Promise<void> {
  done(
    await supabase
      .from("siraj_assignments")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", input.assignmentId)
      .select("id")
      .single(),
  );
}

export async function deleteAssignment(input: { assignmentId: string }): Promise<void> {
  done(await supabase.from("siraj_assignments").delete().eq("id", input.assignmentId).select("id").single());
}

/** The student's own place in an assigned text; the database keeps the furthest page and the completion. */
export async function saveReading(input: {
  workspaceId: string;
  assignmentId: string;
  studentId: string;
  page: number;
  started: boolean;
}): Promise<void> {
  if (input.started) {
    done(
      await supabase
        .from("siraj_reading_progress")
        .update({ current_page: input.page })
        .eq("assignment_id", input.assignmentId)
        .eq("student_id", input.studentId)
        .select("student_id")
        .single(),
    );
    return;
  }
  const inserted = await supabase
      .from("siraj_reading_progress")
      // furthest_page is set by the database (no insert right on it); the generated type cannot know that.
      .insert({
        workspace_id: input.workspaceId,
        assignment_id: input.assignmentId,
        student_id: input.studentId,
        current_page: input.page,
      } as { workspace_id: string; assignment_id: string; student_id: string; current_page: number; furthest_page: number })
      .select("student_id")
      .single();
  // Opened twice at once (two tabs, or a quick double render): the row exists, so record the page on it.
  if ((inserted.error as { code?: string } | null)?.code === "23505") {
    await saveReading({ ...input, started: true });
    return;
  }
  done(inserted);
}

/** A student records the page they opened in a library text chosen on their own. */
export async function saveFreeReading(input: {
  workspaceId: string;
  textId: string;
  studentId: string;
  page: number;
  started: boolean;
}): Promise<void> {
  if (input.started) {
    done(
      await supabase
        .from("siraj_free_reading")
        .update({ current_page: input.page })
        .eq("text_id", input.textId)
        .eq("student_id", input.studentId)
        .select("student_id")
        .single(),
    );
    return;
  }
  const inserted = await supabase
    .from("siraj_free_reading")
    // furthest_page is set by the database (no insert right on it); the generated type cannot know that.
    .insert({
      workspace_id: input.workspaceId,
      text_id: input.textId,
      student_id: input.studentId,
      current_page: input.page,
    } as { workspace_id: string; text_id: string; student_id: string; current_page: number; furthest_page: number })
    .select("student_id")
    .single();
  if ((inserted.error as { code?: string } | null)?.code === "23505") {
    await saveFreeReading({ ...input, started: true });
    return;
  }
  done(inserted);
}

/** A student replaces the temporary password with their own, then records that it was changed. */
export async function changeStudentPassword(input: { userId: string; password: string }): Promise<void> {
  const updated = await supabase.auth.updateUser({ password: input.password });
  if (updated.error) throw updated.error;
  done(
    await supabase
      .from("student_accounts")
      .update({ must_change_password: false })
      .eq("user_id", input.userId)
      .select("user_id")
      .single(),
  );
}

/* ---------- Comprehension answers ---------- */

/** Asks the server to evaluate the answers of an assignment with Claude. Never throws for a student:
 *  the teacher can always ask again. Returns how many answers were evaluated. */
export async function evaluateAnswers(input: { assignmentId: string }): Promise<{ evaluated: number; more: boolean }> {
  const result = await supabase.functions.invoke("siraj-evaluate", { body: { assignmentId: input.assignmentId } });
  if (!result.error) {
    const data = result.data as { evaluated?: number; more?: boolean };
    return { evaluated: data.evaluated ?? 0, more: data.more ?? false };
  }
  let code = "server_error";
  const context = (result.error as { context?: unknown }).context;
  if (context instanceof Response) {
    try {
      const found = ((await context.json()) as { code?: unknown })?.code;
      if (typeof found === "string") code = found;
    } catch {
      // Not JSON: keep the general code.
    }
  }
  throw { code: `siraj.${code}`, message: "" };
}

/** Saves a student's answers (new ones inserted, changed ones updated), then asks for an evaluation. */
export async function saveAnswers(input: {
  workspaceId: string;
  assignmentId: string;
  studentId: string;
  items: { ordinal: number; answer: string; exists: boolean; changed: boolean }[];
}): Promise<void> {
  const fresh = input.items.filter((item) => !item.exists && item.answer.trim() !== "");
  if (fresh.length > 0)
    done(
      await supabase.from("siraj_answers").insert(
        fresh.map((item) => ({
          workspace_id: input.workspaceId,
          assignment_id: input.assignmentId,
          student_id: input.studentId,
          question_ordinal: item.ordinal,
          answer: item.answer.trim(),
        })),
      ),
    );
  for (const item of input.items.filter((row) => row.exists && row.changed && row.answer.trim() !== ""))
    done(
      await supabase
        .from("siraj_answers")
        .update({ answer: item.answer.trim() })
        .eq("assignment_id", input.assignmentId)
        .eq("student_id", input.studentId)
        .eq("question_ordinal", item.ordinal),
    );
  // The evaluation runs on the server; a failure here never loses the student's answers.
  try {
    await evaluateAnswers({ assignmentId: input.assignmentId });
  } catch {
    // The teacher can evaluate again from the answers screen.
  }
}

/** The teacher's review of one answer: written once, changed until the release. */
export async function saveReview(input: {
  workspaceId: string;
  assignmentId: string;
  studentId: string;
  ordinal: number;
  level: ReviewLevel;
  comment: string;
  exists: boolean;
}): Promise<void> {
  const comment = blankToNull(input.comment);
  if (input.exists)
    done(
      await supabase
        .from("siraj_answer_reviews")
        .update({ level: input.level, comment })
        .eq("assignment_id", input.assignmentId)
        .eq("student_id", input.studentId)
        .eq("question_ordinal", input.ordinal),
    );
  else
    done(
      // reviewed_by and reviewed_at are set by the database from the signed-in teacher.
      await supabase.from("siraj_answer_reviews").insert({
        workspace_id: input.workspaceId,
        assignment_id: input.assignmentId,
        student_id: input.studentId,
        question_ordinal: input.ordinal,
        level: input.level,
        comment,
      } as never),
    );
}

/** Adopts Claude's evaluations as the teacher's reviews, for answers the teacher has not reviewed yet. */
export async function adoptAiReviews(input: {
  workspaceId: string;
  assignmentId: string;
  items: SirajAiReview[];
}): Promise<number> {
  if (input.items.length === 0) return 0;
  done(
    await supabase.from("siraj_answer_reviews").insert(
      input.items.map((item) => ({
        workspace_id: input.workspaceId,
        assignment_id: input.assignmentId,
        student_id: item.studentId,
        question_ordinal: item.ordinal,
        level: item.level,
        comment: item.comment,
      })) as never,
    ),
  );
  return input.items.length;
}

/** Releases the reviews of an assignment to its students. Never undone. */
export async function releaseResults(input: { assignmentId: string }): Promise<void> {
  // The workspace and the releasing teacher are set by the database.
  done(await supabase.from("siraj_result_releases").insert({ assignment_id: input.assignmentId } as never));
}
