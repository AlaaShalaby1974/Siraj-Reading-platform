/**
 * Library editing (the platform editor only: the owner's account; owner decision, 28 Dec 2026).
 * A new story starts as a draft nobody else sees; images go to the public `library` bucket; publishing
 * puts it on the shelves of its stage. The database keeps texts that students already have stable.
 */
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Eye,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { toast } from "sonner";
import {
  deleteDraftText,
  importStoryPackage,
  saveLibraryText,
  setTextStatus,
  uploadLibraryImage,
} from "@/lib/actions";
import { editorTextsQueryOptions, loadEditorDraft } from "@/lib/data";
import type {
  EditorDraft,
  EditorText,
  SirajGenre,
  SirajStage,
  SirajTheme,
} from "@/lib/domain";
import { useMessages } from "@/lib/messages";
import { SIRAJ_GENRES, SIRAJ_STAGES, SIRAJ_THEMES } from "@/lib/siraj";
import { libraryAssetUrl } from "@/lib/supabase";
import { PackageProblem, readStoryPackage } from "@/lib/story-package";
import { describeError } from "@/lib/errors";
import { DOMAINS, domainOf } from "@/lib/performance";
import { useAction } from "@/lib/use-action";
import {
  Card,
  Pill,
  Spinner,
  inputClass,
  primaryButton,
  quietButton,
} from "@/components/ui";
import { ask } from "@/components/ui";
import { TextPreview } from "./Pages";

const emptyDraft = (): EditorDraft => ({
  id: null,
  title: "",
  subtitle: "",
  summary: "",
  stage: "4-5",
  genre: "story",
  theme: "",
  targetSkills: "",
  coverPath: null,
  assetsSource: "storage",
  status: "draft",
  pages: [{ heading: "", body: "", imagePath: null, imageAlt: "" }],
  words: [],
  questions: [],
});

export function LibraryEditorPage() {
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  if (draft)
    return <EditorForm initial={draft} onBack={() => setDraft(null)} />;
  return (
    <Suspense fallback={<Spinner />}>
      <TextList onNew={() => setDraft(emptyDraft())} onEdit={setDraft} />
    </Suspense>
  );
}

/**
 * «استيراد قصة»: one or several «ملف قصة» (zip) files, each read and checked, then saved as a draft
 * with its pictures; one bad file does not stop the others. Used in تحرير المكتبة and المحتوى.
 */
export function ImportButton({ label }: { label?: string }) {
  const all = useMessages();
  const m = all.library;
  const queryClient = useQueryClient();
  const picker = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);

  async function importFiles(files: File[]) {
    if (files.length === 0) return;
    setImporting({ done: 0, total: files.length });
    let imported = 0;
    try {
      const texts = await queryClient.fetchQuery(editorTextsQueryOptions);
      const titles = new Set(texts.map((text) => text.title.trim()));
      for (const [i, file] of files.entries()) {
        try {
          const story = await readStoryPackage(file);
          if (titles.has(story.title)) {
            toast.error(m.importExists(story.title));
          } else {
            await importStoryPackage(story);
            titles.add(story.title);
            imported += 1;
          }
        } catch (error) {
          const problem = error instanceof PackageProblem ? error.message : describeError(error, all.errors);
          toast.error(m.importFailed(file.name, problem), { duration: 10_000 });
        }
        setImporting({ done: i + 1, total: files.length });
      }
    } catch (error) {
      toast.error(describeError(error, all.errors));
    } finally {
      setImporting(null);
      await Promise.all(
        [["siraj-editor-texts"], ["siraj-library"], ["siraj-content-counts"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    }
    if (imported > 0) toast.success(m.imported(imported));
  }

  return (
    <>
      <button
        type="button"
        className={`${quietButton} flex items-center gap-2`}
        disabled={importing !== null}
        title={m.importHint}
        onClick={() => picker.current?.click()}
      >
        <Upload className="h-5 w-5" />
        {importing ? m.importing(importing.done, importing.total) : label ?? m.import}
      </button>
      <input
        ref={picker}
        type="file"
        accept=".zip,application/zip"
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          void importFiles(files);
        }}
      />
    </>
  );
}

function TextList({
  onNew,
  onEdit,
}: {
  onNew: () => void;
  onEdit: (draft: EditorDraft) => void;
}) {
  const all = useMessages();
  const m = all.library;
  const { data: texts } = useSuspenseQuery(editorTextsQueryOptions);
  const [preview, setPreview] = useState<EditorText | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const invalidate = [
    ["siraj-editor-texts"],
    ["siraj-library"],
    ["siraj-content-counts"],
  ] as const;
  const status = useAction(setTextStatus, { invalidate });
  const remove = useAction(deleteDraftText, { invalidate });
  return (
    <section className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">{m.list}</h3>
            <p className="text-sm text-gray-500">{m.hint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ImportButton />
            <button
              type="button"
              className={`${primaryButton} flex items-center gap-2`}
              onClick={onNew}
            >
              <Plus className="h-5 w-5" />
              {m.add}
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500">{m.importHint}</p>
        {texts.length === 0 ? (
          <p className="py-6 text-center text-gray-500">{m.empty}</p>
        ) : null}
        <ul className="divide-y divide-gray-100">
          {texts.map((text) => (
            <li
              key={text.id}
              className="flex flex-wrap items-center gap-4 py-3"
            >
              <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-violet-100">
                {text.coverPath ? (
                  <img
                    src={text.coverPath}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-indigo-950">
                  {text.title}
                  {text.collection === "heritage" ? (
                    <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{all.siraj.student.shelves.heritage}</span>
                  ) : null}
                </p>
                <p className="text-xs text-gray-500">
                  {all.siraj.stage[text.stage]} · {all.siraj.genre[text.genre]}
                  {text.theme ? ` · ${all.siraj.theme[text.theme]}` : ""} ·{" "}
                  {all.siraj.pages(text.pageCount)} ·{" "}
                  {all.pages.content.head.questions}: {text.questionCount}
                </p>
              </div>
              <Pill tone={text.status === "published" ? "green" : "orange"}>
                {text.status === "published" ? m.published : m.draft}
              </Pill>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`${quietButton} flex items-center gap-1`}
                  disabled={opening === text.id}
                  onClick={async () => {
                    setOpening(text.id);
                    try {
                      onEdit(await loadEditorDraft(text.id));
                    } finally {
                      setOpening(null);
                    }
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  {m.edit}
                </button>
                {text.pageCount > 0 ? (
                  <button
                    type="button"
                    className={`${quietButton} flex items-center gap-1`}
                    onClick={() => setPreview(text)}
                  >
                    <Eye className="h-4 w-4" />
                    {m.preview}
                  </button>
                ) : null}
                {text.status === "draft" ? (
                  <>
                    <button
                      type="button"
                      className={quietButton}
                      disabled={status.isPending}
                      onClick={() => {
                        void ask(m.publishConfirm(text.title)).then((ok) => {
                          if (ok)
                            status.mutate({
                              textId: text.id,
                              status: "published",
                            });
                        });
                      }}
                    >
                      {m.publish}
                    </button>
                    <button
                      type="button"
                      className={`${quietButton} flex items-center gap-1 text-red-700`}
                      disabled={remove.isPending}
                      onClick={() => {
                        void ask(m.removeConfirm(text.title)).then((ok) => {
                          if (ok) remove.mutate({ textId: text.id });
                        });
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                      {m.remove}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={quietButton}
                    disabled={status.isPending}
                    onClick={() => {
                      void ask(m.unpublishConfirm(text.title)).then((ok) => {
                        if (ok)
                          status.mutate({ textId: text.id, status: "draft" });
                      });
                    }}
                  >
                    {m.unpublish}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      {preview ? (
        <TextPreview
          text={{
            id: preview.id,
            title: preview.title,
            summary: preview.summary,
            stage: preview.stage,
            genre: preview.genre,
            theme: preview.theme,
            subtitle: preview.subtitle,
            coverPath: preview.coverPath,
            pageCount: preview.pageCount,
          }}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </section>
  );
}

function EditorForm({
  initial,
  onBack,
}: {
  initial: EditorDraft;
  onBack: () => void;
}) {
  const all = useMessages();
  const m = all.library;
  const f = m.fields;
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<EditorDraft>(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const update = (patch: Partial<EditorDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));
  const save = useAction(saveLibraryText, {
    success: m.saved,
    invalidate: [
      ["siraj-editor-texts"],
      ["siraj-library"],
      ["siraj-content-counts"],
      ["siraj-pages"],
    ],
    onSuccess: (id) => update({ id }),
  });
  const canUpload = draft.id !== null && draft.assetsSource === "storage";
  /** A new cover is saved at once, so the uploaded file is never left without its text. */
  const setCover = (coverPath: string | null) => {
    const next = { ...draft, coverPath };
    setDraft(next);
    if (next.id && next.title.trim() !== "") save.mutate(next);
  };

  const submit = () => {
    if (draft.title.trim() === "") return setProblem(m.missingTitle);
    if (
      draft.pages.some((page) => page.imagePath && page.imageAlt.trim() === "")
    )
      return setProblem(m.missingAlt);
    setProblem(null);
    save.mutate(draft);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className={`${quietButton} flex items-center gap-2`}
          onClick={() => {
            void queryClient.invalidateQueries({
              queryKey: ["siraj-editor-texts"],
            });
            onBack();
          }}
        >
          <ArrowRight className="h-4 w-4" />
          {m.back}
        </button>
        <h2 className="text-xl font-extrabold text-indigo-950">
          {draft.id ? m.editTitle(draft.title || "—") : m.newTitle}
        </h2>
        <Pill tone={draft.status === "published" ? "green" : "orange"}>
          {draft.status === "published" ? m.published : m.draft}
        </Pill>
      </div>

      <Card className="space-y-4">
        <h3 className="text-lg font-bold">{m.sections.basics}</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label={f.title}>
            <input
              className={inputClass}
              maxLength={200}
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </Field>
          <Field label={f.subtitle}>
            <input
              className={inputClass}
              maxLength={200}
              value={draft.subtitle}
              onChange={(e) => update({ subtitle: e.target.value })}
            />
          </Field>
          <Field label={f.stage}>
            <select
              className={inputClass}
              value={draft.stage}
              onChange={(e) => update({ stage: e.target.value as SirajStage })}
            >
              {SIRAJ_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {all.siraj.stage[stage]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={f.genre}>
            <select
              className={inputClass}
              value={draft.genre}
              onChange={(e) => update({ genre: e.target.value as SirajGenre })}
            >
              {SIRAJ_GENRES.map((genre) => (
                <option key={genre} value={genre}>
                  {all.siraj.genre[genre]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={f.theme}>
            <select
              className={inputClass}
              value={draft.theme}
              onChange={(e) =>
                update({ theme: e.target.value as SirajTheme | "" })
              }
            >
              <option value="">{f.noTheme}</option>
              {SIRAJ_THEMES.map((theme) => (
                <option key={theme} value={theme}>
                  {all.siraj.theme[theme]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={f.targetSkills}>
            <input
              className={inputClass}
              maxLength={300}
              value={draft.targetSkills}
              onChange={(e) => update({ targetSkills: e.target.value })}
            />
          </Field>
        </div>
        <Field label={f.summary}>
          <textarea
            className={`${inputClass} min-h-24`}
            maxLength={1000}
            value={draft.summary}
            onChange={(e) => update({ summary: e.target.value })}
          />
        </Field>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-bold">{m.sections.cover}</h3>
        <ImageSlot
          draft={draft}
          path={draft.coverPath}
          kind="cover"
          canUpload={canUpload}
          onChange={setCover}
          tall
        />
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-bold">{m.sections.pages}</h3>
        {draft.pages.map((page, index) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-gray-100 bg-gray-50/50 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="font-bold text-violet-800">
                {m.pageLabel(index + 1)}
              </p>
              {draft.pages.length > 1 ? (
                <button
                  type="button"
                  className="text-sm text-red-600 hover:underline"
                  onClick={() =>
                    update({ pages: draft.pages.filter((_, i) => i !== index) })
                  }
                >
                  {m.removeRow}
                </button>
              ) : null}
            </div>
            <Field label={f.heading}>
              <input
                className={inputClass}
                maxLength={200}
                value={page.heading}
                onChange={(e) =>
                  update({
                    pages: draft.pages.map((p, i) =>
                      i === index ? { ...p, heading: e.target.value } : p,
                    ),
                  })
                }
              />
            </Field>
            <Field label={f.body}>
              <textarea
                className={`${inputClass} min-h-40 leading-loose`}
                value={page.body}
                onChange={(e) =>
                  update({
                    pages: draft.pages.map((p, i) =>
                      i === index ? { ...p, body: e.target.value } : p,
                    ),
                  })
                }
              />
            </Field>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <ImageSlot
                draft={draft}
                path={page.imagePath}
                kind="scene"
                canUpload={canUpload}
                onChange={(imagePath) =>
                  update({
                    pages: draft.pages.map((p, i) =>
                      i === index ? { ...p, imagePath } : p,
                    ),
                  })
                }
              />
              {page.imagePath ? (
                <Field label={f.imageAlt}>
                  <input
                    className={inputClass}
                    maxLength={300}
                    value={page.imageAlt}
                    onChange={(e) =>
                      update({
                        pages: draft.pages.map((p, i) =>
                          i === index ? { ...p, imageAlt: e.target.value } : p,
                        ),
                      })
                    }
                  />
                </Field>
              ) : null}
            </div>
          </div>
        ))}
        <button
          type="button"
          className={`${quietButton} flex items-center gap-1`}
          onClick={() =>
            update({
              pages: [
                ...draft.pages,
                { heading: "", body: "", imagePath: null, imageAlt: "" },
              ],
            })
          }
        >
          <Plus className="h-4 w-4" />
          {m.addPage}
        </button>
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="space-y-3">
          <h3 className="text-lg font-bold">{m.sections.words}</h3>
          {draft.words.map((word, index) => (
            <div key={index} className="flex items-start gap-2">
              <input
                className={`${inputClass} w-40 shrink-0`}
                placeholder={f.word}
                maxLength={60}
                value={word.word}
                onChange={(e) =>
                  update({
                    words: draft.words.map((w, i) =>
                      i === index ? { ...w, word: e.target.value } : w,
                    ),
                  })
                }
              />
              <input
                className={inputClass}
                placeholder={f.meaning}
                maxLength={300}
                value={word.meaning}
                onChange={(e) =>
                  update({
                    words: draft.words.map((w, i) =>
                      i === index ? { ...w, meaning: e.target.value } : w,
                    ),
                  })
                }
              />
              <RemoveButton
                label={m.removeRow}
                onClick={() =>
                  update({ words: draft.words.filter((_, i) => i !== index) })
                }
              />
            </div>
          ))}
          <button
            type="button"
            className={`${quietButton} flex items-center gap-1`}
            onClick={() =>
              update({ words: [...draft.words, { word: "", meaning: "" }] })
            }
          >
            <Plus className="h-4 w-4" />
            {m.addWord}
          </button>
        </Card>
        <Card className="space-y-3">
          <h3 className="text-lg font-bold">{m.sections.questions}</h3>
          {draft.questions.map((question, index) => (
            <div key={index} className="flex items-start gap-2">
              <span className="mt-3 w-6 shrink-0 text-center font-bold text-violet-700">
                {index + 1}
              </span>
              <div className="flex-1 space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    className={inputClass}
                    placeholder={f.skill}
                    maxLength={60}
                    value={question.skill}
                    onChange={(e) =>
                      update({
                        questions: draft.questions.map((q, i) =>
                          i === index ? { ...q, skill: e.target.value, domain: q.domain || (domainOf(e.target.value) ?? "") } : q,
                        ),
                      })
                    }
                  />
                  <select
                    className={inputClass}
                    aria-label={f.domain}
                    value={question.domain}
                    onChange={(e) =>
                      update({ questions: draft.questions.map((q, i) => (i === index ? { ...q, domain: e.target.value } : q)) })
                    }
                  >
                    <option value="">{f.noDomain}</option>
                    {DOMAINS.map((domain) => (
                      <option key={domain} value={domain}>
                        {all.dash.domainNames[domain]}
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  className={`${inputClass} min-h-20`}
                  placeholder={f.prompt}
                  maxLength={600}
                  value={question.prompt}
                  onChange={(e) =>
                    update({
                      questions: draft.questions.map((q, i) =>
                        i === index ? { ...q, prompt: e.target.value } : q,
                      ),
                    })
                  }
                />
              </div>
              <RemoveButton
                label={m.removeRow}
                onClick={() =>
                  update({
                    questions: draft.questions.filter((_, i) => i !== index),
                  })
                }
              />
            </div>
          ))}
          <button
            type="button"
            className={`${quietButton} flex items-center gap-1`}
            onClick={() =>
              update({
                questions: [...draft.questions, { skill: "", prompt: "", domain: "" }],
              })
            }
          >
            <Plus className="h-4 w-4" />
            {m.addQuestion}
          </button>
        </Card>
      </div>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-violet-100 bg-white/95 p-4 shadow-lg backdrop-blur">
        {problem ? (
          <p className="me-auto text-sm text-red-700">{problem}</p>
        ) : null}
        <button
          type="button"
          className={primaryButton}
          disabled={save.isPending}
          onClick={submit}
        >
          {save.isPending ? m.saving : draft.id ? m.saveChanges : m.save}
        </button>
      </div>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      {children}
    </label>
  );
}

function RemoveButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="mt-2 rounded-lg p-2 text-red-600 hover:bg-red-50"
      onClick={onClick}
    >
      <Trash2 className="h-4 w-4" />
    </button>
  );
}

function ImageSlot({
  draft,
  path,
  kind,
  canUpload,
  onChange,
  tall = false,
}: {
  draft: EditorDraft;
  path: string | null;
  kind: "cover" | "scene";
  canUpload: boolean;
  onChange: (path: string | null) => void;
  tall?: boolean;
}) {
  const m = useMessages().library;
  const input = useRef<HTMLInputElement>(null);
  const upload = useAction(uploadLibraryImage, {
    onSuccess: (stored) => onChange(stored),
  });
  const url = libraryAssetUrl(path, draft.assetsSource);
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-gray-700">
        {kind === "cover" ? m.sections.cover : m.fields.image}
      </p>
      <div className="flex items-end gap-3">
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-violet-200 bg-violet-50 text-violet-300 ${
            tall ? "h-48 w-36" : "h-28 w-40"
          }`}
        >
          {url ? (
            <img src={url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImagePlus className="h-8 w-8" />
          )}
        </div>
        {draft.assetsSource === "site" ? (
          <p className="text-xs text-gray-500">{m.siteImages}</p>
        ) : !canUpload ? (
          <p className="text-xs text-gray-500">{m.saveFirst}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <input
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file && draft.id)
                  upload.mutate({ textId: draft.id, kind, file });
              }}
            />
            <button
              type="button"
              className={`${quietButton} flex items-center gap-1`}
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
            >
              <Upload className="h-4 w-4" />
              {upload.isPending ? m.uploading : path ? m.replace : m.upload}
            </button>
            {path ? (
              <button
                type="button"
                className="text-start text-xs text-red-600 hover:underline"
                onClick={() => onChange(null)}
              >
                {m.removeImage}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
