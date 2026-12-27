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
  | { kind: "staff"; userId: string; fullName: string; email: string | null; memberships: Membership[] };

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
  /** An illustration on the page (a file of this site) and its description. */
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
  /** The cover (a file of this site), or null for a generated cover. */
  coverPath: string | null;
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
