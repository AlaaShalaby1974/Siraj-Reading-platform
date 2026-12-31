/**
 * Siraj's domain types. The data lives in the ACALA database (Supabase); these are the shapes the
 * pages use. Kept in step with ACALA's src/lib/acala/domain.ts.
 */

/** A signed-in student. Students are never staff and hold no membership. */
export type StudentSession = {
  studentId: string;
  workspaceId: string;
  displayName: string;
  mustChangePassword: boolean;
};

export type SchoolRole = "teacher" | "school_lead";

/** A staff member's place in one workspace (a school subscription). */
export type Membership = {
  workspaceId: string;
  workspaceName: string;
  /** The platform administrator of this subscription: creates the students' accounts. */
  isAdmin: boolean;
  schoolRoles: { schoolId: string; role: SchoolRole }[];
};

export type Session =
  | { kind: "student"; userId: string; student: StudentSession | null }
  | {
      kind: "staff";
      userId: string;
      fullName: string;
      email: string | null;
      memberships: Membership[];
      /** May add and edit library texts (the platform editor: the owner's account only). */
      isEditor: boolean;
      /** Made by the administrator with a temporary password that is not yet changed. */
      mustChangePassword: boolean;
    };

export type ClassSummary = {
  id: string;
  workspaceId: string;
  schoolId: string | null;
  schoolName: string | null;
  name: string;
  gradeLabel: string | null;
  /** The signed-in user teaches this class. */
  teaches: boolean;
};

export type RosterStudent = { id: string; displayName: string; externalRef: string | null };

export type ClassRoster = {
  klass: ClassSummary;
  students: RosterStudent[];
  teachers: string[];
};

/* ---------- Siraj: the school reading platform ---------- */

export type SirajStage = "1-3" | "4-5" | "6-7" | "8-9" | "10-12";
/** The seven themes of «سلسلة سراج للقصص القصيرة». */
export type SirajTheme =
  | "adventure"
  | "mystery"
  | "science_fiction"
  | "history_heritage"
  | "identity"
  | "relationships"
  | "environment";
export type SirajGenre = "story" | "informational" | "poem" | "book" | "other";
/** One page of a library text; a book's page may open a chapter. */
export type SirajPage = {
  ordinal: number;
  body: string;
  heading: string | null;
  /** An illustration on the page (its address: a site file or the library bucket) and its description. */
  imagePath: string | null;
  imageAlt: string | null;
};

export type SirajText = {
  id: string;
  title: string;
  summary: string | null;
  stage: SirajStage;
  genre: SirajGenre;
  theme: SirajTheme | null;
  subtitle: string | null;
  /** The cover's address (a site file or the library bucket), or null for a generated cover. */
  coverPath: string | null;
  /** When the text entered the library (for "new in the library"). */
  createdAt?: string;
  /** "heritage" for retellings of classic Arabic literature (the «من كنوز الأدب العربي» shelf). */
  collection?: "heritage" | null;
  pageCount: number;
};

export type SirajProgress = {
  studentId: string;
  currentPage: number;
  furthestPage: number;
  completedAt: string | null;
  lastReadAt: string;
};

export type SirajAssignment = {
  id: string;
  workspaceId: string;
  classId: string;
  text: SirajText;
  dueOn: string | null;
  note: string | null;
  createdAt: string;
  archivedAt: string | null;
  progress: SirajProgress[];
};

/** A text a student opened from the library on their own (free reading). */
export type SirajFreeReading = { textId: string; progress: SirajProgress };

/** What a student sees: the library of their stage, their own free reading, and their stage(s). */
export type StudentLibrary = { stages: SirajStage[]; texts: SirajText[]; reading: SirajFreeReading[] };

/** Free reading of a class's students, for the class staff. */
export type ClassFreeReading = { text: SirajText; progress: SirajProgress }[];

/** Whether a student has a Siraj account (no email or password is ever read back). */
export type StudentAccountStatus = {
  studentId: string;
  mustChangePassword: boolean;
  disabledAt: string | null;
  createdAt: string;
};

/** Returned once by the server when an account is created or its password reset, for printing. */
export type StudentCredential = { studentId: string; displayName: string; username: string; password: string };

/* ---------- Comprehension answers (step 20) ---------- */

export type SirajQuestion = { ordinal: number; skill: string; prompt: string; afterPage: number | null };
/** 1 not yet, 2 approaching, 3 meets, 4 exceeds. A judgement of one answer, never of reading activity. */
export type ReviewLevel = 1 | 2 | 3 | 4;
export type SirajAnswer = { studentId: string; ordinal: number; answer: string; updatedAt: string };
export type SirajReview = { studentId: string; ordinal: number; level: ReviewLevel; comment: string | null };
/** Claude's proposal for one answer; staff only. */
export type SirajAiReview = { studentId: string; ordinal: number; level: ReviewLevel; comment: string; stale: boolean };
export type AnswerSheet = {
  questions: SirajQuestion[];
  answers: SirajAnswer[];
  reviews: SirajReview[];
  aiReviews: SirajAiReview[];
  released: boolean;
};

/* ---------- Team (the administrator's staff list) ---------- */

export type StaffRole = "teacher" | "school_lead" | "institution_admin";

export type TeamMember = {
  memberId: string;
  userId: string;
  fullName: string;
  isAdmin: boolean;
  active: boolean;
  schools: { schoolId: string; role: SchoolRole; active: boolean }[];
  classIds: string[];
  /** null: the person set their own password; true: still the temporary one. */
  mustChangePassword: boolean | null;
};

export type TeamData = {
  members: TeamMember[];
  schools: { id: string; name: string }[];
  classes: { id: string; name: string; schoolId: string | null; gradeLabel: string | null }[];
};

export type StaffCredential = { userId: string; email: string; password: string; fullName?: string };

/* ---------- Library editing (platform editor) ---------- */

export type EditorText = {
  id: string;
  title: string;
  subtitle: string | null;
  summary: string | null;
  stage: SirajStage;
  genre: SirajGenre;
  theme: SirajTheme | null;
  targetSkills: string | null;
  status: "draft" | "published";
  coverPath: string | null;
  assetsSource: "site" | "storage";
  collection: "heritage" | null;
  pageCount: number;
  questionCount: number;
};

export type EditorDraft = {
  id: string | null;
  title: string;
  subtitle: string;
  summary: string;
  stage: SirajStage;
  genre: SirajGenre;
  theme: SirajTheme | "";
  targetSkills: string;
  coverPath: string | null;
  assetsSource: "site" | "storage";
  status: "draft" | "published";
  pages: { heading: string; body: string; imagePath: string | null; imageAlt: string }[];
  words: { word: string; meaning: string }[];
  /** domain: one of the five reading domains (performance.ts DOMAINS), or "" when not set.
   *  afterPage: in a book, the page that ends the chapter the question belongs to (null: the whole text). */
  questions: { skill: string; prompt: string; domain: string; afterPage?: number | null }[];
};

/** A school's request from the public page (seen by the platform editor only). */
export interface SchoolRequest {
  id: string;
  schoolName: string;
  contactName: string;
  jobTitle: string | null;
  email: string;
  phone: string | null;
  emirate: string | null;
  studentsCount: number | null;
  message: string | null;
  status: "new" | "contacted" | "closed";
  notes: string | null;
  createdAt: string;
}

export interface SchoolRequestForm {
  school_name: string;
  contact_name: string;
  job_title: string;
  email: string;
  phone: string;
  emirate: string;
  students_count: string;
  message: string;
  website: string;
}

/** A message from a teacher (to a class) or the school leadership (to a class or the whole school). */
export interface SirajAnnouncement {
  id: string;
  classId: string | null;
  schoolId: string | null;
  authorId: string;
  title: string;
  body: string;
  startsAt: string;
  endsAt: string | null;
  createdAt: string;
}
