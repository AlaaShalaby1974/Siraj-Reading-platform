/** Staff pages that do not depend on one class: the reading library, the content overview and settings. */
import { useSuspenseQuery } from "@tanstack/react-query";
import { BookOpen, BookText, Feather, FileQuestion, Layers, Library, Lightbulb, Plus, Search, Shield, UserRound } from "lucide-react";
import { Suspense, useState } from "react";
import type { ReactNode } from "react";
import { contentCountsQueryOptions, sirajLibraryQueryOptions, textPagesQueryOptions } from "@/lib/data";
import type { Membership, SirajGenre, SirajStage, SirajText, SirajTheme } from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { SIRAJ_GENRES, SIRAJ_STAGES, themesOf } from "@/lib/siraj";
import { Card, Modal, Spinner } from "@/components/ui";

const tabClass = (active: boolean) =>
  `rounded-full px-5 py-2 text-sm font-semibold transition-all ${
    active ? "bg-gradient-to-l from-violet-600 to-indigo-500 text-white shadow-md" : "border border-gray-200 bg-white text-gray-700 hover:border-violet-300"
  }`;
const selectClass = "rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 outline-none focus:border-violet-400";

/* ---------- Reading: the whole published library ---------- */

export function ReadingPage({ onAddStory }: { onAddStory?: () => void }) {
  const all = useMessages();
  const m = all.pages.reading;
  const { data: texts } = useSuspenseQuery(sirajLibraryQueryOptions);
  const [genre, setGenre] = useState<SirajGenre | "all">("all");
  const [stage, setStage] = useState<SirajStage | "all">("all");
  const [theme, setTheme] = useState<SirajTheme | "all">("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<SirajText | null>(null);
  const genres = SIRAJ_GENRES.filter((item) => texts.some((text) => text.genre === item));
  const shown = texts.filter(
    (text) =>
      (genre === "all" || text.genre === genre) &&
      (stage === "all" || text.stage === stage) &&
      (theme === "all" || text.theme === theme) &&
      (query.trim() === "" || text.title.includes(query.trim()) || (text.summary ?? "").includes(query.trim())),
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist">
        {(["all", ...genres] as const).map((key) => (
          <button key={key} type="button" role="tab" aria-selected={genre === key} className={tabClass(genre === key)} onClick={() => setGenre(key)}>
            {key === "all" ? m.all : all.siraj.shelf[key]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-400" />
          <input className="w-full bg-transparent text-sm outline-none" placeholder={m.search} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select className={selectClass} value={stage} onChange={(event) => setStage(event.target.value as SirajStage | "all")}>
          <option value="all">{m.stage}</option>
          {SIRAJ_STAGES.map((item) => (
            <option key={item} value={item}>
              {all.siraj.stage[item]}
            </option>
          ))}
        </select>
        <select className={selectClass} value={theme} onChange={(event) => setTheme(event.target.value as SirajTheme | "all")}>
          <option value="all">{m.theme}</option>
          {themesOf(texts).map((item) => (
            <option key={item} value={item}>
              {all.siraj.theme[item]}
            </option>
          ))}
        </select>
        {onAddStory ? (
          <button
            type="button"
            onClick={onAddStory}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-4 py-2 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4" />
            {all.library.add}
          </button>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <Card className="text-center text-gray-600">{m.empty}</Card>
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-5">
          {shown.map((text) => (
            <div key={text.id} className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md transition-all hover:-translate-y-1 hover:shadow-xl">
              <Cover text={text} />
              <div className="space-y-2 p-4">
                <h3 className="line-clamp-2 font-extrabold text-indigo-950">{text.title}</h3>
                <p className="text-xs text-gray-500">
                  {all.siraj.stage[text.stage]} · {text.theme ? all.siraj.theme[text.theme] : all.siraj.genre[text.genre]}
                </p>
                <button
                  type="button"
                  className="w-full rounded-xl bg-gradient-to-l from-violet-600 to-indigo-500 px-3 py-2 text-sm font-bold text-white transition-transform hover:scale-[1.02]"
                  onClick={() => setOpen(text)}
                >
                  {m.read}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {open ? (
        <Suspense fallback={null}>
          <TextPreview text={open} onClose={() => setOpen(null)} />
        </Suspense>
      ) : null}
    </section>
  );
}

const GENRE_ICON: Record<SirajGenre, typeof BookOpen> = { story: BookOpen, informational: Lightbulb, poem: Feather, book: BookText, other: Layers };

function Cover({ text }: { text: SirajText }) {
  const Icon = GENRE_ICON[text.genre];
  return (
    <div className="h-48 overflow-hidden bg-violet-50">
      {text.coverPath ? (
        <img src={text.coverPath} alt={text.title} loading="lazy" className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-violet-500 to-indigo-600 p-4 text-center text-white">
          <Icon className="h-10 w-10 opacity-90" />
          <span className="line-clamp-2 text-sm font-bold">{text.title}</span>
        </div>
      )}
    </div>
  );
}

export function TextPreview({ text, onClose }: { text: SirajText; onClose: () => void }) {
  const m = useMessages().pages.reading;
  const { data: pages } = useSuspenseQuery(textPagesQueryOptions(text.id));
  const [index, setIndex] = useState(0);
  const page = pages[index];
  return (
    <Modal
      title={text.title}
      onClose={onClose}
      wide
      footer={
        <>
          <span className="me-auto self-center text-sm text-gray-500">{m.page(index + 1, pages.length)}</span>
          <button type="button" className="rounded-xl border px-4 py-2 text-sm" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            ‹
          </button>
          <button type="button" className="rounded-xl border px-4 py-2 text-sm" disabled={index >= pages.length - 1} onClick={() => setIndex(index + 1)}>
            ›
          </button>
        </>
      }
    >
      {page ? (
        <div className="leading-loose text-gray-800">
          {page.heading ? <h4 className="mb-3 text-lg font-bold text-violet-700">{page.heading}</h4> : null}
          {page.imagePath ? (
            <img src={page.imagePath} alt={page.imageAlt ?? ""} className="mb-4 max-h-80 rounded-2xl object-cover sm:float-end sm:ms-6 sm:w-48" />
          ) : null}
          {page.body.split("\n\n").map((paragraph, i) => (
            <p key={i} className="mb-3 text-lg">
              {paragraph}
            </p>
          ))}
        </div>
      ) : null}
    </Modal>
  );
}

/* ---------- Content: what the library holds ---------- */

export function ContentPage({ onAddStory }: { onAddStory?: () => void }) {
  const all = useMessages();
  const m = all.pages.content;
  const { data: texts } = useSuspenseQuery(sirajLibraryQueryOptions);
  const { data: counts } = useSuspenseQuery(contentCountsQueryOptions);
  const total = (record: Record<string, number>) => Object.values(record).reduce((sum, n) => sum + n, 0);
  const tiles: { key: string; label: string; value: number; icon: typeof BookOpen; tone: string }[] = [
    { key: "story", label: m.tiles.story, value: texts.filter((t) => t.genre === "story").length, icon: BookOpen, tone: "text-orange-600 bg-orange-50" },
    { key: "informational", label: m.tiles.informational, value: texts.filter((t) => t.genre === "informational").length, icon: Lightbulb, tone: "text-blue-600 bg-blue-50" },
    { key: "poem", label: m.tiles.poem, value: texts.filter((t) => t.genre === "poem").length, icon: Feather, tone: "text-pink-600 bg-pink-50" },
    { key: "book", label: m.tiles.book, value: texts.filter((t) => t.genre === "book").length, icon: BookText, tone: "text-green-600 bg-green-50" },
    { key: "questions", label: m.tiles.questions, value: total(counts.questions), icon: FileQuestion, tone: "text-violet-600 bg-violet-50" },
    { key: "words", label: m.tiles.words, value: total(counts.words), icon: Library, tone: "text-amber-600 bg-amber-50" },
  ];
  return (
    <section className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map(({ key, label, value, icon: Icon, tone }) => (
          <div key={key} className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm">
            <span className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
              <Icon className="h-6 w-6" />
            </span>
            <p className="text-3xl font-extrabold text-indigo-950">{value}</p>
            <p className="text-sm font-semibold text-gray-600">{label}</p>
          </div>
        ))}
      </div>
      <Card className="space-y-3">
        <h3 className="text-lg font-bold">{m.byStage}</h3>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {SIRAJ_STAGES.map((stage) => {
            const n = texts.filter((text) => text.stage === stage).length;
            return (
              <div key={stage} className={`rounded-xl px-4 py-3 ${n === 0 ? "bg-gray-50 text-gray-400" : "bg-violet-50 text-violet-800"}`}>
                <p className="text-xs font-semibold">{all.siraj.stage[stage]}</p>
                <p className="text-2xl font-extrabold">{n === 0 ? "—" : n}</p>
                {n === 0 ? <p className="text-[11px]">{m.emptyStage}</p> : null}
              </div>
            );
          })}
        </div>
      </Card>
      <Card className="space-y-3 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">{m.list}</h3>
          {onAddStory ? (
            <button
              type="button"
              onClick={onAddStory}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-orange-600 to-orange-500 px-4 py-2 text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02]"
            >
              <Plus className="h-4 w-4" />
              {all.library.add}
            </button>
          ) : null}
        </div>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-gray-500">
            <tr>
              {(["title", "stage", "genre", "theme", "pages", "questions"] as const).map((key) => (
                <th key={key} className="py-2 text-start font-medium">
                  {m.head[key]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {texts.map((text) => (
              <tr key={text.id}>
                <td className="py-2 font-semibold">{text.title}</td>
                <td className="py-2">{all.siraj.stage[text.stage]}</td>
                <td className="py-2">{all.siraj.genre[text.genre]}</td>
                <td className="py-2">{text.theme ? all.siraj.theme[text.theme] : "—"}</td>
                <td className="py-2">{text.pageCount}</td>
                <td className="py-2">{counts.questions[text.id] ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {onAddStory ? null : <p className="text-xs text-gray-500">{m.howToAdd}</p>}
      </Card>
    </section>
  );
}

/* ---------- Settings ---------- */

const STAGE_GRADES: Record<SirajStage, string> = { "1-3": "1–3", "4-5": "4–5", "6-7": "6–7", "8-9": "8–9", "10-12": "10–12" };

export function SettingsPage({
  fullName,
  roleLabel,
  membership,
  accounts,
}: {
  fullName: string;
  roleLabel: string;
  membership: Membership;
  accounts: ReactNode;
}) {
  const all = useMessages();
  const m = all.pages.settings;
  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <UserRound className="h-5 w-5 text-violet-600" />
            {m.account}
          </h3>
          <dl className="space-y-2 text-sm">
            <Row label={m.name} value={fullName} />
            <Row label={m.role} value={roleLabel} />
            <Row label={m.workspace} value={membership.workspaceName} />
          </dl>
        </Card>
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Layers className="h-5 w-5 text-violet-600" />
            {m.stages}
          </h3>
          <ul className="grid grid-cols-2 gap-2 text-sm">
            {SIRAJ_STAGES.map((stage, index) => (
              <li key={stage} className="rounded-xl bg-violet-50 px-3 py-2 font-semibold text-violet-800">
                {index + 1}. {m.stageRow(STAGE_GRADES[stage])}
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500">{m.stagesNote}</p>
        </Card>
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Shield className="h-5 w-5 text-violet-600" />
            {m.privacy}
          </h3>
          <p className="text-sm leading-relaxed text-gray-600">{m.privacyNote}</p>
        </Card>
      </div>
      {accounts ? (
        <div className="space-y-3">
          <h3 className="text-xl font-bold">{m.accounts}</h3>
          {accounts}
        </div>
      ) : null}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-gray-100 pb-2 last:border-0">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-semibold text-gray-900">{value}</dd>
    </div>
  );
}

export { Spinner };
