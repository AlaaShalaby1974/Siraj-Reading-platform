/**
 * The page before sign-in (the owner's second design, 28 Dec 2026). Every figure on it is true of the
 * platform; the library's size is not shown until it can be read from the library itself.
 */
import { ArrowLeft, ChevronDown, PlayCircle, UserRound } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { useMessages } from "@/lib/messages";
import { SchoolRequestModal } from "./SchoolRequestForm";

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Landing({ onSignIn }: { onSignIn: () => void }) {
  const m = useMessages().landing;
  const [requesting, setRequesting] = useState(false);
  return (
    <div className="overflow-x-clip">
      {requesting ? <SchoolRequestModal onClose={() => setRequesting(false)} /> : null}
      {/* Hero: the design's scene, with the words on its plain right-hand side */}
      <section id="top" className="relative overflow-hidden bg-[#f6f2ff] lg:aspect-[1672/316] lg:min-h-[310px]">
        <img
          src="/landing/hero-scene.webp"
          alt={m.heroAlt}
          className="absolute inset-0 hidden h-full w-full object-cover object-[0%_100%] lg:block"
        />
        <div className="relative flex items-start justify-start px-5 pb-6 pt-8 sm:px-8 lg:h-full lg:px-10 lg:pb-0 lg:pt-[1.6%]">
          <div className="w-full max-w-[32rem] space-y-3 text-start xl:space-y-4">
            <h1 className="text-4xl font-extrabold leading-tight text-indigo-950 sm:text-5xl lg:text-[2.6rem] xl:text-5xl">
              {m.title1}
              <span className="mt-1 block bg-gradient-to-l from-amber-600 to-orange-700 bg-clip-text text-transparent">{m.title2}</span>
            </h1>
            <p className="border-s-4 border-amber-400 ps-3 text-lg leading-relaxed text-gray-800 lg:text-base xl:text-lg">{m.lead}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={onSignIn}
                className="flex items-center gap-2 rounded-full bg-gradient-to-l from-violet-800 to-violet-600 px-6 py-2.5 text-lg font-bold text-white shadow-lg transition-transform hover:scale-[1.03]"
              >
                <UserRound className="h-5 w-5" />
                {m.signIn}
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => go("features")}
                className="flex items-center gap-2 rounded-full border-2 border-violet-700 bg-white/90 px-6 py-2.5 text-lg font-bold text-indigo-950 shadow transition-transform hover:scale-[1.03]"
              >
                <PlayCircle className="h-5 w-5 text-violet-700" />
                {m.learnMore}
              </button>
            </div>
          </div>
        </div>
        <img src="/landing/hero-scene.webp" alt="" aria-hidden="true" className="h-56 w-full object-cover object-[0%_100%] sm:h-72 lg:hidden" />
      </section>

      {/* Features */}
      <section id="features" className="relative z-30 mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:mt-5 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {m.features.map((feature, index) => {
            const icon = ["f-book", "f-bars", "f-brain", "f-layers"][index] ?? "f-book";
            return (
              <div key={feature.title} className="space-y-2 rounded-3xl border border-violet-100 bg-white p-6 text-center shadow-[0_10px_30px_rgba(76,29,149,0.12)]">
                <Pic name={icon} className="mx-auto h-16 w-16" />
                <h3 className="text-lg font-extrabold text-indigo-950">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-gray-600">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Facts */}
      <section className="mt-8 border-b border-violet-100 py-6">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 md:grid-cols-4 md:divide-x md:divide-x-reverse md:divide-violet-200">
          {m.facts.map((fact, index) => {
            const icon = ["s-book", "s-users", "s-layers", "s-growth"][index] ?? "s-book";
            return (
              <div key={fact.label} className="flex items-center justify-center gap-3">
                <Pic name={icon} className="h-12 w-12 shrink-0" />
                <div>
                  <p className="text-3xl font-extrabold text-indigo-950">
                    <bdi dir="ltr">{fact.value}</bdi>
                  </p>
                  <p className="text-sm text-gray-700">{fact.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Audiences + steps */}
      <section className="mx-auto max-w-[90rem] space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        <div id="about-siraj" className="space-y-5">
          <SectionHead icon="users-2">{m.forWhom}</SectionHead>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1.25fr]">
            {m.audiences.map((audience, index) => (
              <div key={audience.title} className="flex items-end gap-4 overflow-hidden rounded-3xl border border-violet-100 bg-gradient-to-l from-violet-50 to-white pe-5 ps-3 pt-3 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
                <img
                  src={`/landing/${["student", "teacher", "lead"][index]}.webp`}
                  alt=""
                  className="h-24 w-auto shrink-0 object-contain object-bottom xl:h-28"
                />
                <div className="min-w-0 flex-1 self-center pb-3 text-start">
                  <h3 className="text-xl font-extrabold text-violet-700">{audience.title}</h3>
                  <p className="text-[15px] leading-relaxed text-gray-700">{audience.body}</p>
                </div>
              </div>
            ))}
            <img src="/landing/tablet.webp" alt="" aria-hidden="true" className="hidden h-full max-h-44 w-full rounded-3xl object-cover xl:block" />
          </div>
        </div>

        <div id="schools" className="mx-auto max-w-4xl space-y-5 rounded-3xl border border-violet-100 bg-white p-6 shadow-[0_6px_20px_rgba(76,29,149,0.08)]">
          <SectionHead icon="school">{m.stepsTitle}</SectionHead>
          <ol className="flex flex-col items-stretch gap-4 rounded-2xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-start">
            {m.steps.map((step, index) => {
              const icon = ["card", "gear", "team"][index] ?? "card";
              return (
                <li key={step.title} className="contents">
                  {index > 0 ? <ArrowLeft className="mx-auto mt-6 hidden h-6 w-6 shrink-0 text-violet-500 sm:block" aria-hidden="true" /> : null}
                  <div className="flex-1 space-y-1.5 text-center">
                    <span className="relative mx-auto block w-fit">
                      <Pic name={icon} className="h-14 w-14" />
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
          <button
            type="button"
            onClick={() => setRequesting(true)}
            className="mx-auto flex items-center gap-2 rounded-2xl bg-gradient-to-l from-amber-400 to-amber-300 px-6 py-3 font-bold text-indigo-950 shadow-md transition-transform hover:scale-[1.03]"
          >
            <Pic name="school" className="h-6 w-6" />
            {m.contactCta}
          </button>
          <p className="text-center text-sm text-gray-600">{m.contactNote}</p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl space-y-4 px-4 pb-14 sm:px-6">
        <SectionHead icon="checklist">{m.faqTitle}</SectionHead>
        {m.faq.map((item) => (
          <Faq key={item.q} q={item.q} a={item.a} />
        ))}
      </section>
    </div>
  );
}

/** One of the design's purple-and-gold icons (public/icons). */
function Pic({ name, className }: { name: string; className: string }) {
  return <img src={`/icons/${name}.webp`} alt="" aria-hidden="true" className={`object-contain ${className}`} />;
}

function SectionHead({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-2xl font-extrabold text-indigo-950 sm:text-3xl">
      <Pic name={icon} className="h-10 w-10" />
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
