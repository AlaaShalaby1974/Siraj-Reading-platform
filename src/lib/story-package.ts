/**
 * «ملف قصة»: one story in one .zip, so a whole story (text, pictures, words, questions) enters the
 * library in one step. The zip holds story.json and the pictures it names:
 *
 *   {
 *     "format": "siraj-story/1",
 *     "code": "م4-001",                      (optional: the production-map code)
 *     "title": "…", "subtitle": "…", "summary": "…",
 *     "stage": "8-9", "genre": "story", "theme": "environment", "targetSkills": "…",
 *     "cover": { "file": "cover.jpg" },
 *     "pages": [{ "heading": null, "body": "…\n\n…", "image": "page-1.jpg", "imageAlt": "…" }],
 *     "words": [{ "word": "…", "meaning": "…" }],
 *     "questions": [{ "skill": "…", "prompt": "…", "domain": "comprehension", "afterPage": 4 }]   (afterPage: optional, books)
 *   }
 *
 * Reading is checked here, in the browser, before anything is written; the database checks again.
 */
import { unzipSync, strFromU8 } from "fflate";
import type { SirajGenre, SirajStage, SirajTheme } from "./domain";
import { DOMAINS } from "./performance";
import { SIRAJ_GENRES, SIRAJ_STAGES, SIRAJ_THEMES } from "./siraj";

export type StoryPackage = {
  code: string | null;
  title: string;
  subtitle: string;
  summary: string;
  stage: SirajStage;
  genre: SirajGenre;
  theme: SirajTheme | "";
  targetSkills: string;
  collection: "heritage" | null;
  cover: File | null;
  pages: { heading: string; body: string; image: File | null; imageAlt: string }[];
  words: { word: string; meaning: string }[];
  questions: { skill: string; prompt: string; domain: string; afterPage: number | null }[];
};

/** A problem with a file, in Arabic, shown to the platform editor as it is. */
export class PackageProblem extends Error {}

const IMAGE = /\.(jpe?g|png|webp)$/i;
const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export async function readStoryPackage(file: File): Promise<StoryPackage> {
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new PackageProblem("الملف ليس ملف قصة مضغوطًا (zip).");
  }
  // Files may sit inside one folder of the zip: names are matched by their last part.
  const byName = new Map<string, Uint8Array>();
  for (const [path, data] of Object.entries(entries)) {
    if (path.endsWith("/") || path.startsWith("__MACOSX/")) continue;
    byName.set(path.split("/").pop() ?? path, data);
  }
  const json = byName.get("story.json");
  if (!json) throw new PackageProblem("لا يوجد ملف story.json داخل الملف المضغوط.");
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(strFromU8(json)) as Record<string, unknown>;
  } catch {
    throw new PackageProblem("ملف story.json غير صالح.");
  }
  if (raw.format !== "siraj-story/1") throw new PackageProblem("صيغة الملف غير معروفة (المتوقع siraj-story/1).");

  const picture = (name: unknown, where: string): File | null => {
    const wanted = text(name);
    if (wanted === "") return null;
    const data = byName.get(wanted.split("/").pop() ?? wanted);
    if (!data || !IMAGE.test(wanted)) throw new PackageProblem(`الصورة «${wanted}» (${where}) غير موجودة في الملف.`);
    const extension = wanted.split(".").pop()!.toLowerCase();
    return new File([data as BlobPart], wanted, { type: TYPES[extension] });
  };

  const title = text(raw.title);
  if (title === "") throw new PackageProblem("القصة بلا عنوان.");
  const stage = text(raw.stage) as SirajStage;
  if (!SIRAJ_STAGES.includes(stage)) throw new PackageProblem(`المرحلة «${text(raw.stage)}» غير معروفة.`);
  const genre = (text(raw.genre) || "story") as SirajGenre;
  if (!SIRAJ_GENRES.includes(genre)) throw new PackageProblem(`النوع «${genre}» غير معروف.`);
  const theme = text(raw.theme) as SirajTheme | "";
  if (theme !== "" && !SIRAJ_THEMES.includes(theme)) throw new PackageProblem(`الموضوع «${theme}» غير معروف.`);

  const rawPages = Array.isArray(raw.pages) ? (raw.pages as Record<string, unknown>[]) : [];
  const pages = rawPages.map((page, i) => {
    const body = text(page.body);
    if (body === "") throw new PackageProblem(`الصفحة ${i + 1} بلا نص.`);
    const image = picture(page.image, `الصفحة ${i + 1}`);
    const imageAlt = text(page.imageAlt);
    if (image && imageAlt === "") throw new PackageProblem(`صورة الصفحة ${i + 1} بلا وصف.`);
    return { heading: text(page.heading), body, image, imageAlt };
  });
  if (pages.length === 0) throw new PackageProblem("القصة بلا صفحات.");

  const words = (Array.isArray(raw.words) ? (raw.words as Record<string, unknown>[]) : [])
    .map((item) => ({ word: text(item.word), meaning: text(item.meaning) }))
    .filter((item) => item.word !== "" && item.meaning !== "");
  const questions = (Array.isArray(raw.questions) ? (raw.questions as Record<string, unknown>[]) : [])
    .map((item) => ({
      skill: text(item.skill),
      prompt: text(item.prompt),
      domain: text(item.domain),
      // In a book: the page that ends the question's chapter.
      afterPage: typeof item.afterPage === "number" && Number.isInteger(item.afterPage) && item.afterPage >= 1 ? item.afterPage : null,
    }))
    .filter((item) => item.prompt !== "");
  for (const question of questions) {
    if (question.domain !== "" && !DOMAINS.includes(question.domain as (typeof DOMAINS)[number])) {
      throw new PackageProblem(`مجال السؤال «${question.domain}» غير معروف.`);
    }
  }

  const cover = raw.cover && typeof raw.cover === "object" ? (raw.cover as Record<string, unknown>).file : raw.cover;
  return {
    code: text(raw.code) || null,
    title,
    subtitle: text(raw.subtitle),
    summary: text(raw.summary),
    stage,
    genre,
    theme,
    targetSkills: text(raw.targetSkills),
    collection: text(raw.collection) === "heritage" ? "heritage" : null,
    cover: picture(cover, "الغلاف"),
    pages,
    words,
    questions,
  };
}
