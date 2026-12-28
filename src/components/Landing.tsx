/**
 * The page before sign-in (the owner's second design, 28 Dec 2026). Every figure on it is true of the
 * platform; the library's size is not shown until it can be read from the library itself.
 */
import { ArrowLeft, BarChart3, BookOpen, BrainCircuit, ChevronDown, FileText, Layers, Library, School, Settings2, UserRound, Users } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { useMessages } from "@/lib/messages";

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Landing() {
  const m = useMessages().landing;
  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section id="top" className="relative overflow-hidden bg-violet-100">
        <img src="/landing/skyline.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[30%_center]" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_left,rgba(255,255,255,0.92)_0%,rgba(255,255,255,0.8)_28%,rgba(255,255,255,0.3)_45%,rgba(255,255,255,0)_58%)] lg:[mask-image:linear-gradient(to_bottom,black_55%,transparent_88%)] max-lg:bg-[linear-gradient(to_bottom,rgba(255,255,255,0.95)_0%,rgba(255,255,255,0.85)_55%,rgba(255,255,255,0.2)_100%)]"
        />
        <div className="relative mx-auto grid max-w-[88rem] items-end gap-6 px-5 pt-10 sm:px-8 lg:min-h-[500px] lg:grid-cols-[1.05fr_1fr] lg:pt-14">
          <div className="space-y-6 self-center pb-10 text-start lg:pb-36">
            <h1 className="text-4xl font-extrabold leading-tight text-indigo-950 sm:text-5xl lg:text-6xl">
              {m.title1}
              <span className="relative mt-2 block w-fit bg-gradient-to-l from-amber-500 to-orange-600 bg-clip-text text-transparent">
                {m.title2}
                <svg viewBox="0 0 200 12" className="absolute -bottom-3 start-0 h-3 w-full" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9 Q100 -2 198 7" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-gray-700 sm:text-xl">{m.lead}</p>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => go("schools")}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-l from-amber-400 to-amber-300 px-7 py-3.5 text-lg font-bold text-indigo-950 shadow-xl transition-transform hover:scale-[1.03]"
              >
                <School className="h-5 w-5" />
                {m.subscribe}
              </button>
              <button
                type="button"
                onClick={() => go("features")}
                className="flex items-center gap-2 rounded-2xl border-2 border-violet-300 bg-white/90 px-7 py-3.5 text-lg font-bold text-violet-800 shadow-lg transition-transform hover:scale-[1.03]"
              >
                <BookOpen className="h-5 w-5" />
                {m.learnMore}
              </button>
            </div>
          </div>
          <img src="/landing/hero.webp" alt={m.heroAlt} className="relative z-10 mx-auto -mb-2 w-full max-w-[38rem] self-end drop-shadow-[0_18px_30px_rgba(76,29,149,0.25)] lg:mx-0 lg:ms-auto lg:-mb-4 lg:max-w-[34rem]" />
        </div>
        <svg viewBox="0 0 1440 120" className="absolute inset-x-0 bottom-0 z-20 h-20 w-full lg:h-28" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 60 Q360 130 760 70 T1440 40 V120 H0 Z" fill="#6d28d9" />
          <path d="M0 70 Q360 140 760 80 T1440 50" fill="none" stroke="#f5c542" strokeWidth="6" />
          <path d="M0 85 Q380 150 760 95 T1440 70 V120 H0 Z" fill="#faf5ff" />
        </svg>
      </section>

      {/* Features */}
      <section id="features" className="relative z-30 mx-auto -mt-16 max-w-7xl px-4 sm:px-6 lg:-mt-24 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {m.features.map((feature, index) => {
            const Icon = [Library, BarChart3, BrainCircuit, Layers][index] ?? Library;
            return (
              <div key={feature.title} className="space-y-2 rounded-3xl border border-violet-100 bg-white p-6 text-center shadow-[0_10px_30px_rgba(76,29,149,0.12)]">
                <Icon className="mx-auto h-10 w-10 text-violet-600" />
                <h3 className="text-lg font-extrabold text-indigo-950">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-gray-600">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Facts */}
      <section className="mt-12 bg-gradient-to-l from-[#4c1d95] via-[#5b21b6] to-[#4c1d95] py-8 text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 md:grid-cols-4">
          {m.facts.map((fact, index) => {
            const Icon = [BookOpen, Users, Layers, BarChart3][index] ?? BookOpen;
            return (
              <div key={fact.label} className="flex items-center justify-center gap-3">
                <Icon className="h-10 w-10 shrink-0 text-violet-200" />
                <div>
                  <p className="text-3xl font-extrabold">
                    <bdi dir="ltr">{fact.value}</bdi>
                  </p>
                  <p className="text-sm text-violet-100">{fact.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Audiences + steps */}
      <section className="mx-auto grid max-w-[90rem] items-start gap-8 px-4 py-14 sm:px-6 xl:grid-cols-[1.45fr_1fr] lg:px-8">
        <div id="about-siraj" className="space-y-5">
          <SectionHead icon={Users}>{m.forWhom}</SectionHead>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {m.audiences.map((audience, index) => (
              <div key={audience.title} className="flex items-center gap-4 rounded-3xl border border-violet-100 bg-white p-4 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
                <img
                  src={`/landing/${["student", "teacher", "lead"][index]}.webp`}
                  alt=""
                  className="h-20 w-20 shrink-0 rounded-full shadow-md ring-4 ring-violet-100 xl:h-24 xl:w-24"
                />
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-violet-700">{audience.title}</h3>
                  <p className="text-sm leading-relaxed text-gray-700">{audience.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div id="schools" className="space-y-5 rounded-3xl border border-violet-100 bg-white p-6 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
          <SectionHead icon={School}>{m.stepsTitle}</SectionHead>
          <ol className="flex flex-col items-stretch gap-4 rounded-2xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-start">
            {m.steps.map((step, index) => {
              const Icon = [FileText, Settings2, Users][index] ?? FileText;
              return (
                <li key={step.title} className="contents">
                  {index > 0 ? <ArrowLeft className="mx-auto mt-6 hidden h-6 w-6 shrink-0 text-violet-500 sm:block" aria-hidden="true" /> : null}
                  <div className="flex-1 space-y-1.5 text-center">
                    <span className="relative mx-auto block w-fit">
                      <Icon className="h-11 w-11 text-violet-600" />
                      <span className="absolute -top-3 -end-4 flex h-7 w-7 items-center justify-center rounded-full bg-violet-700 text-sm font-bold text-white shadow">
                        {index + 1}
                      </span>
                    </span>
                    <p className="pt-1 font-extrabold text-indigo-950">{step.title}</p>
                    <p className="text-xs leading-relaxed text-gray-600">{step.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-center text-sm text-gray-600">{m.contactNote}</p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl space-y-4 px-4 pb-14 sm:px-6">
        <SectionHead icon={FileText}>{m.faqTitle}</SectionHead>
        {m.faq.map((item) => (
          <Faq key={item.q} q={item.q} a={item.a} />
        ))}
      </section>
    </div>
  );
}

function SectionHead({ icon: Icon, children }: { icon: typeof Users; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-2xl font-extrabold text-indigo-950 sm:text-3xl">
      <Icon className="h-8 w-8 text-violet-600" />
      {children}
    </h2>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-violet-100 bg-white shadow-sm">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start font-bold text-indigo-950">
        {q}
        <ChevronDown className={`h-5 w-5 shrink-0 text-violet-600 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? <p className="px-5 pb-4 leading-relaxed text-gray-700">{a}</p> : null}
    </div>
  );
}

/** Links in the header before sign-in. */
export function LandingNav() {
  const m = useMessages().landing.nav;
  const items: [string, string][] = [
    ["top", m.home],
    ["about-siraj", m.about],
    ["features", m.features],
    ["schools", m.schools],
    ["faq", m.faq],
  ];
  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {items.map(([id, label], index) => (
        <button
          key={id}
          type="button"
          onClick={() => go(id)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
            index === 0 ? "bg-gradient-to-l from-violet-700 to-indigo-600 text-white" : "text-indigo-950 hover:bg-violet-50"
          }`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}

export function SignInButton({ onClick }: { onClick: () => void }) {
  const m = useMessages().landing;
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-l from-violet-700 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-md sm:px-5"
    >
      <UserRound className="h-4 w-4" />
      {m.signIn}
      <ArrowLeft className="hidden h-4 w-4 sm:block" />
    </button>
  );
}
