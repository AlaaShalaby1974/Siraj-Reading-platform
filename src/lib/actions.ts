/** Every write Siraj makes. The database checks each one again (roles, the student-data gate). */
import type { EditorDraft, SchoolRequest, SchoolRequestForm, ReviewLevel, SirajAiReview, StaffCredential, StaffRole, StudentCredential } from "./domain";
import { batches, signInAddress } from "./siraj";
import { supabase } from "./supabase";
import type { StoryPackage } from "./story-package";
import type { TablesInsert } from "./database.types";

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
  const data = (await callAccounts(body)) as { accounts?: StudentCredential[]; failures?: { studentId: string; code: string }[] };
  return { accounts: data.accounts ?? [], failures: data.failures ?? [] };
}

async function callAccounts(body: Record<string, unknown>): Promise<unknown> {
  const result = await supabase.functions.invoke("siraj-accounts", { body });
  if (!result.error) return result.data;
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
    const data = result.data as { evaluated?: number; more?: boolean; failures?: string[]; students?: number };
    // Nothing evaluated but the engine failed: say so instead of looking like success.
    if ((data.evaluated ?? 0) === 0 && (data.failures ?? []).length > 0) throw { code: `siraj.${data.failures?.[0]}`, message: "" };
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

/* ---------- Team (administrator) ---------- */

/** A staff account with a temporary password, shown once. The server checks that the caller is the
 *  workspace's administrator and that the school and classes are the workspace's. */
export async function createStaff(input: {
  workspaceId: string;
  fullName: string;
  email: string;
  role: StaffRole;
  schoolId: string | null;
  classIds: string[];
}): Promise<StaffCredential & { classesAdded: number }> {
  const data = (await callAccounts({ action: "staff_create", ...input })) as {
    staff: StaffCredential;
    classesAdded?: number;
  };
  return { ...data.staff, fullName: input.fullName.trim(), classesAdded: data.classesAdded ?? 0 };
}

/** Adds a person who already has a staff account to the workspace, a school and classes. */
export async function attachStaff(input: {
  workspaceId: string;
  email: string;
  role: StaffRole;
  schoolId: string | null;
  classIds: string[];
}): Promise<{ fullName: string; classesAdded: number }> {
  const data = (await callAccounts({ action: "staff_attach", ...input })) as {
    attached: { fullName: string };
    classesAdded?: number;
  };
  return { fullName: data.attached.fullName, classesAdded: data.classesAdded ?? 0 };
}

/** Takes a member out of one school: their classes there go, and the school row is suspended (rows are kept). */
export async function removeFromSchool(input: {
  workspaceId: string;
  memberId: string;
  userId: string;
  schoolId: string;
  classIds: string[];
}): Promise<void> {
  if (input.classIds.length > 0) {
    const { error } = await supabase
      .from("class_teachers")
      .delete()
      .eq("workspace_id", input.workspaceId)
      .eq("user_id", input.userId)
      .in("class_id", input.classIds);
    if (error) throw error;
  }
  done(
    await supabase
      .from("workspace_member_schools")
      .update({ status: "suspended" })
      .eq("workspace_id", input.workspaceId)
      .eq("member_id", input.memberId)
      .eq("school_id", input.schoolId)
      .select("id")
      .single(),
  );
}

/** A new temporary password for a staff account the administrator made. */
export async function resetStaffPassword(input: { workspaceId: string; userId: string; fullName: string }): Promise<StaffCredential> {
  const data = (await callAccounts({ action: "staff_reset", workspaceId: input.workspaceId, userId: input.userId })) as {
    staff: StaffCredential;
  };
  return { ...data.staff, fullName: input.fullName };
}

/** Suspends or restores a member (the database keeps one active administrator). */
export async function setMemberActive(input: { memberId: string; active: boolean }): Promise<void> {
  done(
    await supabase
      .from("workspace_members")
      .update({ status: input.active ? "active" : "suspended" })
      .eq("id", input.memberId)
      .select("id")
      .single(),
  );
}

export async function addClassTeacher(input: { workspaceId: string; classId: string; userId: string }): Promise<void> {
  done(
    await supabase
      .from("class_teachers")
      .insert({ workspace_id: input.workspaceId, class_id: input.classId, user_id: input.userId })
      .select("class_id")
      .single(),
  );
}

export async function removeClassTeacher(input: { workspaceId: string; classId: string; userId: string }): Promise<void> {
  done(
    await supabase
      .from("class_teachers")
      .delete()
      .eq("workspace_id", input.workspaceId)
      .eq("class_id", input.classId)
      .eq("user_id", input.userId)
      .select("class_id")
      .single(),
  );
}

/** A staff member replaces the temporary password, then records that it was changed. */
export async function changeStaffPassword(input: { userId: string; password: string }): Promise<void> {
  const updated = await supabase.auth.updateUser({ password: input.password });
  if (updated.error) throw updated.error;
  done(
    await supabase
      .from("staff_password_flags")
      .update({ must_change_password: false })
      .eq("user_id", input.userId)
      .select("user_id")
      .single(),
  );
}

/* ---------- Library editing (platform editor) ---------- */

const textColumns = (draft: EditorDraft) => ({
  title: draft.title.trim(),
  subtitle: blankToNull(draft.subtitle),
  summary: blankToNull(draft.summary),
  stage: draft.stage,
  genre: draft.genre,
  theme: draft.theme === "" ? null : draft.theme,
  target_skills: blankToNull(draft.targetSkills),
  cover_path: draft.coverPath,
  assets_source: draft.assetsSource,
});

/** Brings one list of a text (pages, words or questions) to `wanted`, by ordinal: rows that did not
 *  change are not written, so an answered question that stays the same is never touched. */
async function syncParts<T extends Record<string, unknown>>(
  table: "siraj_text_pages" | "siraj_text_words" | "siraj_text_questions",
  textId: string,
  columns: string,
  wanted: T[],
): Promise<void> {
  const current = (await supabase.from(table).select(`ordinal, ${columns}`).eq("text_id", textId)) as unknown as {
    data: (T & { ordinal: number })[] | null;
    error: unknown;
  };
  if (current.error) throw current.error;
  const existing = current.data ?? [];
  const keys = columns.split(",").map((key) => key.trim());
  const same = (a: Record<string, unknown>, b: Record<string, unknown>) => keys.every((key) => (a[key] ?? null) === (b[key] ?? null));
  for (const [index, row] of wanted.entries()) {
    const ordinal = index + 1;
    const found = existing.find((item) => item.ordinal === ordinal);
    if (!found) {
      done(await supabase.from(table).insert({ text_id: textId, ordinal, ...row } as never).select("ordinal").single());
    } else if (!same(found, row)) {
      done(await supabase.from(table).update(row as never).eq("text_id", textId).eq("ordinal", ordinal).select("ordinal").single());
    }
  }
  if (existing.some((item) => item.ordinal > wanted.length)) {
    done(await supabase.from(table).delete().eq("text_id", textId).gt("ordinal", wanted.length));
  }
}

/** Saves the form: the text (a new one starts as a draft), then its pages, words and questions. */
export async function saveLibraryText(draft: EditorDraft): Promise<string> {
  let textId = draft.id;
  if (textId === null) {
    const inserted = await supabase
      .from("siraj_texts")
      .insert({ ...textColumns(draft), status: "draft" })
      .select("id")
      .single();
    if (inserted.error) throw inserted.error;
    textId = inserted.data.id;
  } else {
    done(await supabase.from("siraj_texts").update(textColumns(draft)).eq("id", textId).select("id").single());
  }
  await syncParts(
    "siraj_text_pages",
    textId,
    "heading, body, image_path, image_alt",
    draft.pages
      .filter((page) => page.body.trim() !== "")
      .map((page) => ({
        heading: blankToNull(page.heading),
        body: page.body.trim(),
        image_path: page.imagePath,
        image_alt: page.imagePath ? blankToNull(page.imageAlt) : null,
      })),
  );
  await syncParts(
    "siraj_text_words",
    textId,
    "word, meaning",
    draft.words
      .filter((word) => word.word.trim() !== "" && word.meaning.trim() !== "")
      .map((word) => ({ word: word.word.trim(), meaning: word.meaning.trim() })),
  );
  await syncParts(
    "siraj_text_questions",
    textId,
    "skill, prompt, domain, after_page",
    draft.questions
      .filter((question) => question.prompt.trim() !== "")
      .map((question) => ({
        skill: question.skill.trim() || "فهم",
        prompt: question.prompt.trim(),
        domain: question.domain === "" ? null : question.domain,
        after_page: question.afterPage ?? null,
      })),
  );
  return textId;
}

export async function setTextStatus(input: { textId: string; status: "draft" | "published" }): Promise<void> {
  done(await supabase.from("siraj_texts").update({ status: input.status }).eq("id", input.textId).select("id").single());
}

/** Deletes a draft and its uploaded images. */
export async function deleteDraftText(input: { textId: string }): Promise<void> {
  done(await supabase.from("siraj_texts").delete().eq("id", input.textId).select("id").single());
  const listed = await supabase.storage.from("library").list(input.textId);
  const names = (listed.data ?? []).map((file) => `${input.textId}/${file.name}`);
  if (names.length > 0) await supabase.storage.from("library").remove(names);
}

/** Resizes an image in the browser (longest side 1600 px), stores it as WebP in the `library` bucket
 *  under the text's folder, and returns the stored path ("library/<text id>/<name>.webp"). */
export async function uploadLibraryImage(input: { textId: string; kind: "cover" | "scene"; file: File }): Promise<string> {
  const bitmap = await createImageBitmap(input.file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw { code: "siraj.image_unreadable", message: "" };
  if (blob.size > 5 * 1024 * 1024) throw { code: "siraj.image_too_large", message: "" };
  const suffix = Math.random().toString(36).slice(2, 8).replace(/[^a-z0-9]/g, "x");
  const name = `${input.textId}/${input.kind}-${suffix}.webp`;
  const uploaded = await supabase.storage.from("library").upload(name, blob, { contentType: "image/webp", upsert: false });
  if (uploaded.error) throw uploaded.error;
  return `library/${name}`;
}

/** Puts a whole «ملف قصة» in the library as a draft: the text first (to get its folder), then its
 *  pictures, then the pages again with their pictures. Returns the new text's id. */
export async function importStoryPackage(story: StoryPackage): Promise<string> {
  const draft: EditorDraft = {
    id: null,
    title: story.title,
    subtitle: story.subtitle,
    summary: story.summary,
    stage: story.stage,
    genre: story.genre,
    theme: story.theme,
    targetSkills: story.targetSkills,
    coverPath: null,
    assetsSource: "storage",
    status: "draft",
    pages: story.pages.map((page) => ({ heading: page.heading, body: page.body, imagePath: null, imageAlt: "" })),
    words: story.words,
    questions: story.questions,
  };
  const textId = await saveLibraryText(draft);
  if (story.collection) {
    done(await supabase.from("siraj_texts").update({ collection: story.collection }).eq("id", textId).select("id").single());
  }
  const coverPath = story.cover ? await uploadLibraryImage({ textId, kind: "cover", file: story.cover }) : null;
  const pages = [];
  for (const page of story.pages) {
    const imagePath = page.image ? await uploadLibraryImage({ textId, kind: "scene", file: page.image }) : null;
    pages.push({ heading: page.heading, body: page.body, imagePath, imageAlt: imagePath ? page.imageAlt : "" });
  }
  if (coverPath || pages.some((page) => page.imagePath)) {
    await saveLibraryText({ ...draft, id: textId, coverPath, pages });
  }
  return textId;
}

/** Sends a school's request from the public page: saved in the platform, then emailed to the owner. */
export async function submitSchoolRequest(form: SchoolRequestForm): Promise<void> {
  const result = await supabase.functions.invoke("siraj-school-request", { body: form });
  if (!result.error) return;
  let code = "not_saved";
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

/** The platform editor follows a request up: its status and a private note. */
export async function updateSchoolRequest(change: { id: string; status: SchoolRequest["status"]; notes: string }) {
  const { error } = await supabase
    .from("siraj_school_requests")
    .update({ status: change.status, notes: change.notes.trim() === "" ? null : change.notes.trim() })
    .eq("id", change.id);
  if (error) throw error;
}

/** Erasure of a student's data: requested, then approved by another admin or lead, then executed. */
export async function requestErasure(input: { studentId: string; reason: string }) {
  const { error } = await supabase.rpc("request_erasure", { p_student: input.studentId, p_reason: input.reason });
  if (error) throw error;
}

export async function decideErasure(input: { id: string; approve: boolean }) {
  const { error } = await supabase.rpc(input.approve ? "approve_erasure" : "reject_erasure", { p_request: input.id });
  if (error) throw error;
}

export async function executeErasure(id: string) {
  const { error } = await supabase.rpc("execute_erasure", { p_request: id });
  if (error) throw error;
}

/** Writes or edits an announcement; the database checks who may write to which audience. */
export async function saveAnnouncement(input: {
  id?: string;
  workspaceId: string;
  classId: string | null;
  schoolId: string | null;
  title: string;
  body: string;
  endsAt: string | null;
}): Promise<void> {
  if (input.id) {
    done(
      await supabase
        .from("siraj_announcements")
        .update({ title: input.title.trim(), body: input.body.trim(), ends_at: input.endsAt })
        .eq("id", input.id)
        .select("id")
        .single(),
    );
    return;
  }
  done(
    await supabase
      .from("siraj_announcements")
      // author_id is not sent: the database sets it to the signed-in user (and refuses it as a column).
      .insert({
        workspace_id: input.workspaceId,
        class_id: input.classId,
        school_id: input.classId ? null : input.schoolId,
        title: input.title.trim(),
        body: input.body.trim(),
        ends_at: input.endsAt,
      } as Omit<TablesInsert<"siraj_announcements">, "author_id"> as TablesInsert<"siraj_announcements">)
      .select("id")
      .single(),
  );
}

export async function deleteAnnouncement(id: string): Promise<void> {
  done(await supabase.from("siraj_announcements").delete().eq("id", id).select("id").single());
}
