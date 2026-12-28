/** The privacy policy and the terms of use, open to everyone at #/privacy and #/terms. */
import { ArrowRight, FileText, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { PRIVACY, TERMS } from "@/lib/legal";
import type { LegalDocument } from "@/lib/legal";

export type LegalPage = "privacy" | "terms";

const pageOf = (hash: string): LegalPage | null => (hash === "#/privacy" ? "privacy" : hash === "#/terms" ? "terms" : null);

/** The legal page the address points at, kept in step with the browser's back and forward buttons. */
export function useLegalPage(): [LegalPage | null, () => void] {
  const [page, setPage] = useState<LegalPage | null>(() => pageOf(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setPage(pageOf(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const close = () => {
    history.pushState(null, "", window.location.pathname + window.location.search);
    setPage(null);
  };
  return [page, close];
}

/** Shows an e-mail address in a paragraph as a link that keeps its left-to-right order. */
function WithLinks({ text }: { text: string }) {
  const parts = text.split(/([\w.+-]+@[\w-]+\.[\w.]+)/);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <a key={part} href={`mailto:${part}`} dir="ltr" className="font-semibold text-violet-700 underline">
            {part}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function LegalView({ page, onBack }: { page: LegalPage; onBack: () => void }) {
  const doc: LegalDocument = page === "privacy" ? PRIVACY : TERMS;
  const Icon = page === "privacy" ? ShieldCheck : FileText;
  return (
    <article className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <button type="button" onClick={onBack} className="mb-6 flex items-center gap-1 text-sm font-bold text-violet-700 hover:underline">
        <ArrowRight className="h-4 w-4" />
        العودة
      </button>
      <header className="mb-8 space-y-3">
        <h1 className="flex items-center gap-3 text-3xl font-extrabold text-indigo-950 sm:text-4xl">
          <Icon className="h-9 w-9 text-violet-600" />
          {doc.title}
        </h1>
        <p className="text-sm text-gray-500">{doc.updated}</p>
        <p className="text-lg leading-relaxed text-gray-700">{doc.intro}</p>
      </header>
      <div className="space-y-6">
        {doc.sections.map((section, index) => (
          <section key={section.title} className="rounded-3xl border border-violet-100 bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-xl font-extrabold text-violet-800">
              {index + 1}. {section.title}
            </h2>
            {section.items ? (
              <ul className="mb-2 list-disc space-y-1.5 ps-6 leading-relaxed text-gray-800 marker:text-violet-400">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-2 leading-relaxed text-gray-800">
                <WithLinks text={paragraph} />
              </p>
            ))}
          </section>
        ))}
      </div>
    </article>
  );
}
