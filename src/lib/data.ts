/**
 * Every read Siraj makes, through the signed-in session: row-level security in the ACALA database
 * decides what each person sees (a student their own reading; staff their classes).
 */
import { queryOptions } from "@tanstack/react-query";
import type {
  AnswerSheet,
  ClassFreeReading,
  ClassRoster,
  ClassSummary,
  Membership,
  SchoolRole,
  Session,
  SirajAssignment,
  ReviewLevel,
  SirajPage,
  SirajProgress,
  SirajStage,
  SirajText,
  StudentAccountStatus,
  StudentLibrary,
  StudentSession,
  EditorDraft,
  EditorText,
  SchoolRequest,
  SirajAnnouncement,
  TeamData,
} from "./domain";
import type { ReadingEvent } from "./analytics";
import type { ClassReview } from "./performance";
import { isDomain } from "./performance";
import { stageOfGrade } from "./siraj";
import { libraryAssetUrl, supabase } from "./supabase";

function rows<T>(result: { data: T[] | null; error: unknown }): T[] {
  if (result.error) throw result.error;
  return result.data ?? [];
}

const isSchoolRole = (role: string): role is SchoolRole => role === "teacher" || role === "school_lead";
const byArabic = (a: string, b: string) => a.localeCompare(b, "ar");

/* ---------- Session ---------- */

async function loadSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  if (user.app_metadata?.["acala_role"] === "student") {
    return { kind: "student", userId: user.id, student: await loadStudentSession(user.id) };
  }
  const [profile, members, schoolRows, editor, flag] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("workspace_members").select("workspace_id, is_admin").eq("user_id", user.id).eq("status", "active"),
    supabase
      .from("workspace_member_schools")
      .select("workspace_id, school_id, role")
      .eq("user_id", user.id)
      .eq("status", "active"),
    supabase.from("platform_editors").select("user_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("staff_password_flags").select("must_change_password").eq("user_id", user.id).maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  const memberRows = rows(members);
  const roleRows = rows(schoolRows);
  const workspaces =
    memberRows.length === 0
      ? []
      : rows(
          await supabase
            .from("workspaces")
            .select("id, name, kind")
            .in(
              "id",
              memberRows.map((row) => row.workspace_id),
            ),
        );
  const memberships: Membership[] = workspaces
    .filter((workspace) => workspace.kind === "institution")
    .map((workspace) => ({
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      isAdmin: memberRows.some((row) => row.workspace_id === workspace.id && row.is_admin),
      schoolRoles: roleRows.flatMap((row) =>
        row.workspace_id === workspace.id && isSchoolRole(row.role) ? [{ schoolId: row.school_id, role: row.role }] : [],
      ),
    }))
    .sort((a, b) => byArabic(a.workspaceName, b.workspaceName));
  return {
    kind: "staff",
    userId: user.id,
    fullName: profile.data?.full_name ?? "",
    email: user.email ?? null,
    memberships,
    isEditor: !editor.error && editor.data !== null,
    mustChangePassword: !flag.error && flag.data?.must_change_password === true,
  };
}

async function loadStudentSession(userId: string): Promise<StudentSession | null> {
  const account = await supabase
    .from("student_accounts")
    .select("student_id, workspace_id, must_change_password, disabled_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (account.error) throw account.error;
  if (!account.data || account.data.disabled_at) return null;
  const student = await supabase.from("students").select("display_name").eq("id", account.data.student_id).maybeSingle();
  if (student.error) throw student.error;
  if (!student.data) return null;
  return {
    studentId: account.data.student_id,
    workspaceId: account.data.workspace_id,
    displayName: student.data.display_name,
    mustChangePassword: account.data.must_change_password,
  };
}

export const sessionQueryOptions = queryOptions({ queryKey: ["session"], queryFn: loadSession, staleTime: 60_000 });

/* ---------- Classes (staff) ---------- */

/** The open classes the user may see in a workspace: an administrator all, a school lead their school's,
 *  a teacher their own. */
export const classesQueryOptions = (workspaceId: string, userId: string) =>
  queryOptions({
    queryKey: ["classes", workspaceId, userId],
    queryFn: async (): Promise<ClassSummary[]> => {
      const [classes, schools, mine] = await Promise.all([
        supabase
          .from("class_groups")
          .select("id, workspace_id, school_id, name, grade_label")
          .eq("workspace_id", workspaceId)
          .is("archived_at", null)
          .then(rows),
        supabase.from("schools").select("id, name").eq("workspace_id", workspaceId).then(rows),
        supabase.from("class_teachers").select("class_id").eq("workspace_id", workspaceId).eq("user_id", userId).then(rows),
      ]);
      return classes
        .map((row) => ({
          id: row.id,
          workspaceId: row.workspace_id,
          schoolId: row.school_id,
          schoolName: schools.find((school) => school.id === row.school_id)?.name ?? null,
          name: row.name,
          gradeLabel: row.grade_label,
          teaches: mine.some((item) => item.class_id === row.id),
        }))
        .sort((a, b) => byArabic(a.name, b.name));
    },
    staleTime: 30_000,
  });

/** A class's current students (open enrolment periods) and its teachers' ids. */
export const rosterQueryOptions = (klass: ClassSummary) =>
  queryOptions({
    queryKey: ["roster", klass.workspaceId, klass.id],
    queryFn: async (): Promise<ClassRoster> => {
      const [periods, teachers] = await Promise.all([
        supabase
          .from("class_enrollments")
          .select("student_id")
          .eq("workspace_id", klass.workspaceId)
          .eq("class_id", klass.id)
          .is("ends_on", null)
          .then(rows),
        supabase.from("class_teachers").select("user_id").eq("workspace_id", klass.workspaceId).eq("class_id", klass.id).then(rows),
      ]);
      const ids = [...new Set(periods.map((row) => row.student_id))];
      const students =
        ids.length === 0
          ? []
          : rows(
              await supabase
                .from("students")
                .select("id, display_name, external_ref")
                .in("id", ids)
                .is("archived_at", null),
            );
      return {
        klass,
        students: students
          .map((row) => ({ id: row.id, displayName: row.display_name, externalRef: row.external_ref }))
          .sort((a, b) => byArabic(a.displayName, b.displayName)),
        teachers: teachers.map((row) => row.user_id),
      };
    },
    staleTime: 15_000,
  });

/* ---------- Library and reading ---------- */

const TEXT_COLUMNS = "id, title, summary, stage, genre, theme, subtitle, cover_path, assets_source, collection, created_at";

async function loadTexts(textIds?: readonly string[]): Promise<SirajText[]> {
  // Published only: the platform editor also sees drafts under RLS, but drafts never reach a shelf.
  let query = supabase.from("siraj_texts").select(TEXT_COLUMNS).eq("status", "published").order("title");
  if (textIds) {
    if (textIds.length === 0) return [];
    query = query.in("id", [...textIds]);
  }
  const texts = rows(await query);
  if (texts.length === 0) return [];
  const pages = rows(
    await supabase
      .from("siraj_text_pages")
      .select("text_id")
      .in(
        "text_id",
        texts.map((text) => text.id),
      ),
  );
  return texts.map((text) => ({
    id: text.id,
    title: text.title,
    summary: text.summary,
    stage: text.stage as SirajText["stage"],
    genre: text.genre as SirajText["genre"],
    theme: text.theme as SirajText["theme"],
    subtitle: text.subtitle,
    coverPath: libraryAssetUrl(text.cover_path, text.assets_source),
    createdAt: text.created_at,
    collection: text.collection === "heritage" ? "heritage" : null,
    pageCount: pages.filter((page) => page.text_id === text.id).length,
  }));
}

/** The published library (everyone signed in sees published texts only). */
export const sirajLibraryQueryOptions = queryOptions({
  queryKey: ["siraj-library"],
  queryFn: () => loadTexts(),
  staleTime: 60_000,
});

const toProgress = (row: {
  student_id: string;
  current_page: number;
  furthest_page: number;
  completed_at: string | null;
  last_read_at: string;
}): SirajProgress => ({
  studentId: row.student_id,
  currentPage: row.current_page,
  furthestPage: row.furthest_page,
  completedAt: row.completed_at,
  lastReadAt: row.last_read_at,
});

/** Assignments the caller can see (a class's staff, or a student for their own class), with texts and progress. */
async function loadAssignments(filter: { workspaceId: string; classId?: string }): Promise<SirajAssignment[]> {
  let query = supabase
    .from("siraj_assignments")
    .select("id, workspace_id, class_id, text_id, due_on, note, created_at, archived_at")
    .eq("workspace_id", filter.workspaceId)
    .order("created_at", { ascending: false });
  if (filter.classId) query = query.eq("class_id", filter.classId);
  const assignments = rows(await query);
  if (assignments.length === 0) return [];
  const [texts, progress] = await Promise.all([
    loadTexts([...new Set(assignments.map((row) => row.text_id))]),
    supabase
      .from("siraj_reading_progress")
      .select("assignment_id, student_id, current_page, furthest_page, completed_at, last_read_at")
      .in(
        "assignment_id",
        assignments.map((row) => row.id),
      )
      .then(rows),
  ]);
  return assignments.flatMap((row) => {
    const text = texts.find((item) => item.id === row.text_id);
    if (!text) return [];
    return [
      {
        id: row.id,
        workspaceId: row.workspace_id,
        classId: row.class_id,
        text,
        dueOn: row.due_on,
        note: row.note,
        createdAt: row.created_at,
        archivedAt: row.archived_at,
        progress: progress.filter((item) => item.assignment_id === row.id).map(toProgress),
      },
    ];
  });
}

export const sirajClassQueryOptions = (workspaceId: string, classId: string) =>
  queryOptions({
    queryKey: ["siraj-class", workspaceId, classId],
    queryFn: () => loadAssignments({ workspaceId, classId }),
    staleTime: 15_000,
  });

/** A student's own assignments (RLS limits them to the student's class) with their own progress. */
export const studentHomeQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: ["siraj-student", workspaceId],
    queryFn: () => loadAssignments({ workspaceId }),
    staleTime: 15_000,
  });

export const textPagesQueryOptions = (textId: string) =>
  queryOptions({
    queryKey: ["siraj-pages", textId],
    queryFn: async () =>
      rows(
        await supabase
          .from("siraj_text_pages")
          .select("ordinal, body, heading, image_path, image_alt, siraj_texts(assets_source)")
          .eq("text_id", textId)
          .order("ordinal", { ascending: true }),
      ).map(
        (page): SirajPage => ({
          ordinal: page.ordinal,
          body: page.body,
          heading: page.heading,
          imagePath: libraryAssetUrl(page.image_path, page.siraj_texts?.assets_source),
          imageAlt: page.image_alt,
        }),
      ),
    staleTime: 5 * 60_000,
  });

/** The story words of a text (its glossary), in order; a student reads them once the text is published. */
export const textWordsQueryOptions = (textId: string) =>
  queryOptions({
    queryKey: ["siraj-words", textId],
    queryFn: async () =>
      rows(
        await supabase
          .from("siraj_text_words")
          .select("ordinal, word, meaning")
          .eq("text_id", textId)
          .order("ordinal", { ascending: true }),
      ).map((row) => ({ word: row.word, meaning: row.meaning })),
    staleTime: 5 * 60_000,
  });

const FREE_COLUMNS = "student_id, text_id, current_page, furthest_page, completed_at, last_read_at";

/** A student's library: the published texts of their stage (all stages when their class has no grade),
 *  and what they have opened on their own. The student's classes are visible to them under RLS. */
export const studentLibraryQueryOptions = (studentId: string) =>
  queryOptions({
    queryKey: ["siraj-student-library", studentId],
    queryFn: async (): Promise<StudentLibrary> => {
      const [classes, texts, reading] = await Promise.all([
        supabase.from("class_groups").select("framework_grade_id").is("archived_at", null).then(rows),
        loadTexts(),
        supabase.from("siraj_free_reading").select(FREE_COLUMNS).eq("student_id", studentId).then(rows),
      ]);
      const gradeIds = [
        ...new Set(classes.map((row) => row.framework_grade_id).filter((id): id is string => id !== null)),
      ];
      const grades =
        gradeIds.length === 0
          ? []
          : rows(await supabase.from("framework_grades").select("ordinal").in("id", gradeIds));
      const stages = [
        ...new Set(grades.map((row) => stageOfGrade(row.ordinal)).filter((stage): stage is SirajStage => stage !== null)),
      ];
      return {
        stages,
        texts: stages.length === 0 ? texts : texts.filter((text) => stages.includes(text.stage)),
        reading: reading.map((row) => ({ textId: row.text_id, progress: toProgress(row) })),
      };
    },
    staleTime: 15_000,
  });

/** Free reading of these students (a class's roster), for the class staff, newest first. */
export const classFreeReadingQueryOptions = (workspaceId: string, studentIds: readonly string[]) =>
  queryOptions({
    queryKey: ["siraj-free", workspaceId, [...studentIds].sort()],
    queryFn: async (): Promise<ClassFreeReading> => {
      if (studentIds.length === 0) return [];
      const reading = rows(
        await supabase
          .from("siraj_free_reading")
          .select(FREE_COLUMNS)
          .eq("workspace_id", workspaceId)
          .in("student_id", [...studentIds])
          .order("last_read_at", { ascending: false }),
      );
      const texts = await loadTexts([...new Set(reading.map((row) => row.text_id))]);
      return reading.flatMap((row) => {
        const text = texts.find((item) => item.id === row.text_id);
        return text ? [{ text, progress: toProgress(row) }] : [];
      });
    },
    staleTime: 15_000,
  });

/** Which of these students have a Siraj account. */
export const studentAccountsQueryOptions = (workspaceId: string, studentIds: readonly string[]) =>
  queryOptions({
    queryKey: ["student-accounts", workspaceId, [...studentIds].sort()],
    queryFn: async (): Promise<StudentAccountStatus[]> =>
      studentIds.length === 0
        ? []
        : rows(
            await supabase
              .from("student_accounts")
              .select("student_id, must_change_password, disabled_at, created_at")
              .eq("workspace_id", workspaceId)
              .in("student_id", [...studentIds]),
          ).map((row) => ({
            studentId: row.student_id,
            mustChangePassword: row.must_change_password,
            disabledAt: row.disabled_at,
            createdAt: row.created_at,
          })),
    staleTime: 15_000,
  });

/* ---------- Reading events (reports) ---------- */

/** Every logged page of these students (a class), oldest first; read in pages of 1,000 rows. */
export const classEventsQueryOptions = (workspaceId: string, studentIds: readonly string[]) =>
  queryOptions({
    queryKey: ["siraj-events", workspaceId, [...studentIds].sort()],
    queryFn: async (): Promise<ReadingEvent[]> => {
      if (studentIds.length === 0) return [];
      const all: ReadingEvent[] = [];
      for (let from = 0; ; from += 1000) {
        const page = rows(
          await supabase
            .from("siraj_reading_events")
            .select("id, student_id, text_id, assignment_id, page, new_page, read_on, backfilled")
            .eq("workspace_id", workspaceId)
            .in("student_id", [...studentIds])
            .order("id", { ascending: true })
            .range(from, from + 999),
        );
        all.push(
          ...page.map((row) => ({
            studentId: row.student_id,
            textId: row.text_id,
            assignmentId: row.assignment_id,
            page: row.page,
            newPage: row.new_page,
            readOn: row.read_on,
            backfilled: row.backfilled,
          })),
        );
        if (page.length < 1000) return all;
      }
    },
    staleTime: 30_000,
  });

/* ---------- Comprehension answers ---------- */

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The questions of an assignment's text with the answers the caller may see: a student their own (and
 *  the teacher's reviews once released); staff the class's, with Claude's proposals. */
export const answerSheetQueryOptions = (assignmentId: string, textId: string) =>
  queryOptions({
    queryKey: ["siraj-answers", assignmentId],
    queryFn: async (): Promise<AnswerSheet> => {
      const [questions, answers, reviews, ai, release] = await Promise.all([
        supabase.from("siraj_text_questions").select("ordinal, skill, prompt, after_page").eq("text_id", textId).order("ordinal"),
        supabase.from("siraj_answers").select("student_id, question_ordinal, answer, updated_at").eq("assignment_id", assignmentId),
        supabase.from("siraj_answer_reviews").select("student_id, question_ordinal, level, comment").eq("assignment_id", assignmentId),
        supabase.from("siraj_ai_reviews").select("student_id, question_ordinal, level, comment, answer_hash").eq("assignment_id", assignmentId),
        supabase.from("siraj_result_releases").select("assignment_id").eq("assignment_id", assignmentId),
      ]);
      const answerRows = rows(answers);
      const hashes = new Map(
        await Promise.all(answerRows.map(async (row) => [`${row.student_id}:${row.question_ordinal}`, await sha256Hex(row.answer)] as const)),
      );
      return {
        questions: rows(questions).map((row) => ({ ordinal: row.ordinal, skill: row.skill, prompt: row.prompt, afterPage: row.after_page })),
        answers: answerRows.map((row) => ({
          studentId: row.student_id,
          ordinal: row.question_ordinal,
          answer: row.answer,
          updatedAt: row.updated_at,
        })),
        reviews: rows(reviews).map((row) => ({
          studentId: row.student_id,
          ordinal: row.question_ordinal,
          level: row.level as ReviewLevel,
          comment: row.comment,
        })),
        aiReviews: (ai.error ? [] : (ai.data ?? [])).map((row) => ({
          studentId: row.student_id,
          ordinal: row.question_ordinal,
          level: row.level as ReviewLevel,
          comment: row.comment,
          stale: hashes.get(`${row.student_id}:${row.question_ordinal}`) !== row.answer_hash,
        })),
        released: rows(release).length > 0,
      };
    },
    staleTime: 10_000,
  });

/** How many comprehension questions and words each published text has (content page). */
export const contentCountsQueryOptions = queryOptions({
  queryKey: ["siraj-content-counts"],
  queryFn: async () => {
    const [questions, words] = await Promise.all([
      supabase.from("siraj_text_questions").select("text_id"),
      supabase.from("siraj_text_words").select("text_id"),
    ]);
    const tally = (list: { text_id: string }[]) =>
      list.reduce<Record<string, number>>((acc, row) => ({ ...acc, [row.text_id]: (acc[row.text_id] ?? 0) + 1 }), {});
    return { questions: tally(rows(questions)), words: tally(rows(words)) };
  },
  staleTime: 60_000,
});

/* ---------- Team (administrator) ---------- */

/** The workspace's staff with their schools, classes and first-password state. The administrator
 *  reads every row of the workspace under RLS. */
export const teamQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: ["siraj-team", workspaceId],
    queryFn: async (): Promise<TeamData> => {
      const [members, memberSchools, teachers, schools, classes] = await Promise.all([
        supabase.from("workspace_members").select("id, user_id, is_admin, status").eq("workspace_id", workspaceId),
        supabase.from("workspace_member_schools").select("member_id, school_id, role, status").eq("workspace_id", workspaceId),
        supabase.from("class_teachers").select("class_id, user_id").eq("workspace_id", workspaceId),
        supabase.from("schools").select("id, name").eq("workspace_id", workspaceId),
        supabase
          .from("class_groups")
          .select("id, name, school_id, grade_label, archived_at")
          .eq("workspace_id", workspaceId),
      ]);
      const memberRows = rows(members);
      const userIds = memberRows.map((row) => row.user_id);
      const [profiles, flags] =
        userIds.length === 0
          ? [[], []]
          : await Promise.all([
              supabase.from("profiles").select("id, full_name").in("id", userIds).then(rows),
              supabase.from("staff_password_flags").select("user_id, must_change_password").in("user_id", userIds).then(rows),
            ]);
      const schoolRows = rows(memberSchools);
      const teacherRows = rows(teachers);
      return {
        members: memberRows
          .map((row) => ({
            memberId: row.id,
            userId: row.user_id,
            fullName: profiles.find((p) => p.id === row.user_id)?.full_name ?? "—",
            isAdmin: row.is_admin,
            active: row.status === "active",
            schools: schoolRows.flatMap((s) =>
              s.member_id === row.id && isSchoolRole(s.role)
                ? [{ schoolId: s.school_id, role: s.role, active: s.status === "active" }]
                : [],
            ),
            classIds: teacherRows.filter((t) => t.user_id === row.user_id).map((t) => t.class_id),
            mustChangePassword: flags.find((f) => f.user_id === row.user_id)?.must_change_password ?? null,
          }))
          .sort((a, b) => Number(b.active) - Number(a.active) || byArabic(a.fullName, b.fullName)),
        schools: rows(schools).sort((a, b) => byArabic(a.name, b.name)),
        classes: rows(classes)
          .filter((row) => !row.archived_at)
          .map((row) => ({ id: row.id, name: row.name, schoolId: row.school_id, gradeLabel: row.grade_label }))
          .sort((a, b) => byArabic(a.name, b.name)),
      };
    },
    staleTime: 15_000,
  });

/* ---------- Library editing (platform editor) ---------- */

/** Every text with its state, drafts included (only the platform editor sees drafts). */
export const editorTextsQueryOptions = queryOptions({
  queryKey: ["siraj-editor-texts"],
  queryFn: async (): Promise<EditorText[]> => {
    const texts = rows(
      await supabase
        .from("siraj_texts")
        .select("id, title, subtitle, summary, stage, genre, theme, target_skills, status, cover_path, assets_source, collection, created_at")
        .order("created_at", { ascending: false }),
    );
    if (texts.length === 0) return [];
    const ids = texts.map((text) => text.id);
    const [pages, questions] = await Promise.all([
      supabase.from("siraj_text_pages").select("text_id").in("text_id", ids).then(rows),
      supabase.from("siraj_text_questions").select("text_id").in("text_id", ids).then(rows),
    ]);
    return texts.map((text) => ({
      id: text.id,
      title: text.title,
      subtitle: text.subtitle,
      summary: text.summary,
      stage: text.stage as EditorText["stage"],
      genre: text.genre as EditorText["genre"],
      theme: text.theme as EditorText["theme"],
      targetSkills: text.target_skills,
      status: text.status as EditorText["status"],
      coverPath: libraryAssetUrl(text.cover_path, text.assets_source),
      assetsSource: text.assets_source as EditorText["assetsSource"],
      collection: text.collection === "heritage" ? "heritage" : null,
      pageCount: pages.filter((row) => row.text_id === text.id).length,
      questionCount: questions.filter((row) => row.text_id === text.id).length,
    }));
  },
  staleTime: 10_000,
});

/** One text as the editor's form holds it. */
export async function loadEditorDraft(textId: string): Promise<EditorDraft> {
  const [text, pages, words, questions] = await Promise.all([
    supabase
      .from("siraj_texts")
      .select("id, title, subtitle, summary, stage, genre, theme, target_skills, status, cover_path, assets_source")
      .eq("id", textId)
      .single(),
    supabase.from("siraj_text_pages").select("ordinal, heading, body, image_path, image_alt").eq("text_id", textId).order("ordinal"),
    supabase.from("siraj_text_words").select("ordinal, word, meaning").eq("text_id", textId).order("ordinal"),
    supabase.from("siraj_text_questions").select("ordinal, skill, prompt, domain, after_page").eq("text_id", textId).order("ordinal"),
  ]);
  if (text.error) throw text.error;
  const row = text.data;
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle ?? "",
    summary: row.summary ?? "",
    stage: row.stage as EditorDraft["stage"],
    genre: row.genre as EditorDraft["genre"],
    theme: (row.theme ?? "") as EditorDraft["theme"],
    targetSkills: row.target_skills ?? "",
    coverPath: row.cover_path,
    assetsSource: row.assets_source as EditorDraft["assetsSource"],
    status: row.status as EditorDraft["status"],
    pages: rows(pages).map((p) => ({ heading: p.heading ?? "", body: p.body, imagePath: p.image_path, imageAlt: p.image_alt ?? "" })),
    words: rows(words).map((w) => ({ word: w.word, meaning: w.meaning })),
    questions: rows(questions).map((q) => ({ skill: q.skill, prompt: q.prompt, domain: isDomain(q.domain) ? q.domain : "", afterPage: q.after_page })),
  };
}

/* ---------- Comprehension performance (teacher reviews) ---------- */

/** The teacher's reviews of a class's answers, with each question's skill. Staff of the class read them
 *  under RLS; Claude's proposals are not read here. */
export const classReviewsQueryOptions = (workspaceId: string, assignments: readonly { id: string; textId: string }[]) =>
  queryOptions({
    queryKey: ["siraj-class-reviews", workspaceId, assignments.map((row) => row.id).join(",")],
    queryFn: async (): Promise<ClassReview[]> => {
      if (assignments.length === 0) return [];
      const textIds = [...new Set(assignments.map((row) => row.textId))];
      const [reviews, questions] = await Promise.all([
        supabase
          .from("siraj_answer_reviews")
          .select("assignment_id, student_id, question_ordinal, level, reviewed_at")
          .eq("workspace_id", workspaceId)
          .in("assignment_id", assignments.map((row) => row.id))
          .then(rows),
        supabase.from("siraj_text_questions").select("text_id, ordinal, skill, domain").in("text_id", textIds).then(rows),
      ]);
      const textOf = (assignmentId: string) => assignments.find((row) => row.id === assignmentId)?.textId;
      return reviews.map((row) => ({
        assignmentId: row.assignment_id,
        studentId: row.student_id,
        ordinal: row.question_ordinal,
        level: row.level as ClassReview["level"],
        reviewedAt: row.reviewed_at,
        ...(() => {
          const question = questions.find((q) => q.text_id === textOf(row.assignment_id) && q.ordinal === row.question_ordinal);
          return { skill: question?.skill ?? null, domain: isDomain(question?.domain) ? question.domain : null };
        })(),
      }));
    },
    staleTime: 0,
    refetchOnMount: "always",
  });

/** Which answers of the class's assignments exist (keys only), to count those awaiting the teacher. */
export const classAnswerKeysQueryOptions = (workspaceId: string, assignmentIds: readonly string[]) =>
  queryOptions({
    queryKey: ["siraj-class-reviews", "answers", workspaceId, assignmentIds.join(",")],
    queryFn: async () =>
      assignmentIds.length === 0
        ? []
        : rows(
            await supabase
              .from("siraj_answers")
              .select("assignment_id, student_id, question_ordinal")
              .eq("workspace_id", workspaceId)
              .in("assignment_id", [...assignmentIds]),
          ),
    staleTime: 0,
  });

/* ---------- A student's own results ---------- */

/** The student's own answers and the teacher's reviews of them that were released (RLS shows a
 *  student a review only after its release), with each question's domain. */
export const studentResultsQueryOptions = (studentId: string) =>
  queryOptions({
    queryKey: ["siraj-answers", "mine", studentId],
    queryFn: async () => {
      const [answers, reviews] = await Promise.all([
        supabase.from("siraj_answers").select("assignment_id, question_ordinal").eq("student_id", studentId).then(rows),
        supabase
          .from("siraj_answer_reviews")
          .select("assignment_id, question_ordinal, level, comment")
          .eq("student_id", studentId)
          .then(rows),
      ]);
      const assignmentIds = [...new Set(reviews.map((row) => row.assignment_id))];
      const assignments =
        assignmentIds.length === 0 ? [] : rows(await supabase.from("siraj_assignments").select("id, text_id").in("id", assignmentIds));
      const textIds = [...new Set(assignments.map((row) => row.text_id))];
      const questions =
        textIds.length === 0
          ? []
          : rows(await supabase.from("siraj_text_questions").select("text_id, ordinal, domain, skill").in("text_id", textIds));
      return {
        answeredAssignments: new Set(answers.map((row) => row.assignment_id)).size,
        answers: answers.length,
        reviews: reviews.map((row) => {
          const textId = assignments.find((a) => a.id === row.assignment_id)?.text_id;
          const question = questions.find((q) => q.text_id === textId && q.ordinal === row.question_ordinal);
          return {
            assignmentId: row.assignment_id,
            ordinal: row.question_ordinal,
            level: row.level as 1 | 2 | 3 | 4,
            comment: row.comment,
            domain: isDomain(question?.domain) ? question.domain : null,
            skill: question?.skill ?? null,
          };
        }),
      };
    },
    staleTime: 15_000,
  });

/** The student's own class (RLS shows a student only the classes they are in). */
export const studentClassQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: ["siraj-student-class", workspaceId],
    queryFn: async () => {
      const result = await supabase.from("class_groups").select("name, grade_label").eq("workspace_id", workspaceId).is("archived_at", null).limit(1);
      return result.error ? null : (result.data?.[0] ?? null);
    },
    staleTime: 300_000,
  });

/** Schools' requests from the public page, newest first (the platform editor only). */
export const schoolRequestsQueryOptions = () =>
  queryOptions({
    queryKey: ["siraj-school-requests"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async (): Promise<SchoolRequest[]> => {
      const { data, error } = await supabase
        .from("siraj_school_requests")
        .select("id, school_name, contact_name, job_title, email, phone, emirate, students_count, message, status, notes, created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        schoolName: r.school_name,
        contactName: r.contact_name,
        jobTitle: r.job_title,
        email: r.email,
        phone: r.phone,
        emirate: r.emirate,
        studentsCount: r.students_count,
        message: r.message,
        status: r.status as SchoolRequest["status"],
        notes: r.notes,
        createdAt: r.created_at,
      }));
    },
  });

export interface ErasureRequest {
  id: string;
  studentId: string;
  reason: string;
  status: "requested" | "approved" | "executed" | "rejected";
  requestedBy: string;
  createdAt: string;
  executedAt: string | null;
}

/** The erasure requests this admin or lead can see in the workspace (RLS: their schools only). */
export const erasureRequestsQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: ["erasure-requests", workspaceId],
    staleTime: 0,
    queryFn: async (): Promise<ErasureRequest[]> => {
      const { data, error } = await supabase
        .from("erasure_requests")
        .select("id, student_id, reason, status, requested_by, created_at, executed_at")
        .eq("workspace_id", workspaceId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        studentId: r.student_id,
        reason: r.reason,
        status: r.status as ErasureRequest["status"],
        requestedBy: r.requested_by,
        createdAt: r.created_at,
        executedAt: r.executed_at,
      }));
    },
  });

const ANNOUNCEMENT_COLUMNS = "id, class_id, school_id, author_id, title, body, starts_at, ends_at, created_at";
type AnnouncementRow = {
  id: string;
  class_id: string | null;
  school_id: string | null;
  author_id: string;
  title: string;
  body: string;
  starts_at: string;
  ends_at: string | null;
  created_at: string;
};
const toAnnouncement = (row: AnnouncementRow): SirajAnnouncement => ({
  id: row.id,
  classId: row.class_id,
  schoolId: row.school_id,
  authorId: row.author_id,
  title: row.title,
  body: row.body,
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  createdAt: row.created_at,
});

/** The announcements of a class and of its whole school, newest first (staff). */
export const classAnnouncementsQueryOptions = (klass: ClassSummary) =>
  queryOptions({
    queryKey: ["siraj-announcements", klass.workspaceId, klass.id],
    queryFn: async (): Promise<SirajAnnouncement[]> => {
      const audience = klass.schoolId
        ? `class_id.eq.${klass.id},and(class_id.is.null,school_id.eq.${klass.schoolId})`
        : `class_id.eq.${klass.id}`;
      const { data, error } = await supabase
        .from("siraj_announcements")
        .select(ANNOUNCEMENT_COLUMNS)
        .eq("workspace_id", klass.workspaceId)
        .or(audience)
        .order("starts_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []).map(toAnnouncement);
    },
  });

/** The current announcements for the signed-in student (the database shows only theirs, only while current). */
export const studentAnnouncementsQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: ["siraj-announcements", workspaceId, "mine"],
    staleTime: 60_000,
    queryFn: async (): Promise<SirajAnnouncement[]> => {
      const { data, error } = await supabase
        .from("siraj_announcements")
        .select(ANNOUNCEMENT_COLUMNS)
        .eq("workspace_id", workspaceId)
        .order("starts_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []).map(toAnnouncement);
    },
  });

/** How many texts the library has published: a visitor may count them, nothing more (step 26). */
export const publishedTextCountQueryOptions = queryOptions({
  queryKey: ["siraj-public-text-count"],
  staleTime: 10 * 60_000,
  queryFn: async (): Promise<number> => {
    const { count, error } = await supabase
      .from("siraj_texts")
      .select("id", { count: "exact", head: true })
      .eq("status", "published");
    if (error) throw error;
    return count ?? 0;
  },
});
