import { describe, expect, it } from "vitest";
import { markWords } from "@/lib/siraj";

const words = [
  "فرضية", "عيّنة", "ثبّت", "استبعد", "تذمّر", "الجزيرة الحرارية الحضرية", "الأشعة تحت الحمراء", "مواد الرصف",
].map((word) => ({ word, meaning: "—" }));
const marked = (body: string) => markWords(body, words).filter((piece) => piece.word).map((piece) => piece.text);

describe("story words in the reader", () => {
  it("finds a word with its endings, and ة that becomes ت", () => {
    expect(marked("لا نعرف بعد. عيّنتنا صغيرة")).toEqual(["عيّنتنا"]);
    expect(marked("أعاد الفريق التجربة. ثبّتوا وقت القياس")).toEqual(["ثبّتوا"]);
    expect(marked("استبعدناهما، وسنعيد القياس. تذمّر راشد")).toEqual(["استبعدناهما", "تذمّر"]);
  });
  it("leaves a leading و or ب outside the mark, and lets ال drop inside a phrase", () => {
    expect(marked("هذا مقياس حرارة بالأشعة تحت الحمراء.")).toEqual(["الأشعة تحت الحمراء"]);
    expect(marked("ومواد رصف أفتح لونًا")).toEqual(["مواد رصف"]);
  });
  it("marks a word once on a page and keeps the whole text", () => {
    const body = "فرضية أولى ثم فرضية ثانية";
    expect(marked(body)).toEqual(["فرضية"]);
    expect(markWords(body, words).map((piece) => piece.text).join("")).toBe(body);
  });
  it("does not mark a word inside another word", () => {
    expect(marked("المستبعد")).toEqual([]);
  });
});
