/**
 * The page before sign-in (the owner's second design, 28 Dec 2026). Every figure on it is true of the
 * platform; the library's size is not shown until it can be read from the library itself.
 */
import { ArrowLeft, BarChart3, BookOpen, ChevronDown, Layers, Play, UserRound, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { publishedTextCountQueryOptions } from "@/lib/data";
import { useMessages } from "@/lib/messages";
import { SchoolRequestModal } from "./SchoolRequestForm";

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export function Landing({ onSignIn }: { onSignIn: () => void }) {
  const m = useMessages().landing;
  const [requesting, setRequesting] = useState(false);
  const [watching, setWatching] = useState(false);
  const { data: textCount } = useQuery({ ...publishedTextCountQueryOptions, retry: false });
  return (
    <div className="overflow-x-clip">
      {requesting ? <SchoolRequestModal onClose={() => setRequesting(false)} /> : null}
      {watching ? <VideoModal title={m.videoTitle} onClose={() => setWatching(false)} /> : null}
      {/* Hero: on wide screens the design's scene sits behind the words, on its plain right-hand side; on
          phones the words come first and the scene below them; on landscape tablets and laptops the words sit
          beside the left part of the scene (the children and the book). (A minimum height,
          not an aspect ratio: the ratio widened the banner past the screen and cut the children off.) */}
      <section id="top" className="relative overflow-hidden bg-[#f6f2ff] lg:flex lg:items-stretch 2xl:block 2xl:min-h-[calc(100vw*316/1672)]">
        <img
          src="/landing/hero-scene.webp"
          alt={m.heroAlt}
          className="absolute inset-0 hidden h-full w-full object-cover object-[0%_100%] 2xl:block"
        />
        <div className="relative flex items-start justify-start px-5 pb-6 pt-8 sm:px-8 lg:flex-1 lg:items-center lg:py-8 lg:px-10 2xl:items-start 2xl:px-10 2xl:pb-4 2xl:pt-[1.6%]">
          <div className="w-full max-w-[42rem] space-y-3 text-start 2xl:max-w-[34rem] min-[1800px]:max-w-[42rem] min-[1800px]:space-y-4">
            <h1 className="text-4xl font-extrabold leading-tight text-indigo-950 sm:text-5xl 2xl:text-[2.6rem] min-[1800px]:text-5xl">
              {m.title1}
              <span className="mt-1 block bg-gradient-to-l from-amber-600 to-orange-700 bg-clip-text text-transparent">{m.title2}</span>
            </h1>
            <p className="max-w-[32rem] border-s-4 border-amber-400 ps-3 text-lg leading-relaxed text-gray-800 2xl:text-base min-[1800px]:text-lg">{m.lead}</p>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={onSignIn}
                className="flex items-center gap-2 rounded-full bg-gradient-to-l from-violet-800 to-violet-600 px-6 py-2.5 text-lg font-bold text-white shadow-lg transition-transform hover:scale-[1.03]"
              >
                <UserRound className="h-5 w-5" />
                {m.signIn}
                </button>
              <button
                type="button"
                onClick={() => setRequesting(true)}
                className="flex items-center gap-2 rounded-full bg-gradient-to-l from-amber-400 to-amber-300 px-6 py-2.5 text-lg font-bold text-indigo-950 shadow-lg transition-transform hover:scale-[1.03]"
              >
                <Pic name="school" className="h-6 w-6" />
                {m.subscribe}
              </button>
              <button
                type="button"
                onClick={() => setWatching(true)}
                className="group flex items-center gap-2 px-1 py-2.5 text-base font-bold text-violet-800 hover:text-violet-950"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-700 text-white shadow-md transition-transform group-hover:scale-110">
                  <Play className="ms-0.5 h-4 w-4 fill-current" />
                </span>
                {m.watch}
              </button>
            </div>
          </div>
        </div>
        <div className="relative h-56 sm:h-72 lg:h-auto lg:w-[46%] lg:shrink-0 2xl:hidden">
          {/* On tablets and laptops only the living part of the scene: the lantern, the children and the book */}
          <img src="/landing/hero-scene.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[0%_100%] lg:object-[15%_100%]" />
          <div className="pointer-events-none absolute inset-y-0 start-0 hidden w-16 bg-gradient-to-l from-[#f6f2ff] to-transparent lg:block" />
        </div>
      </section>

      {/* Features, on the design's flowing lavender band */}
      <section
        id="features"
        className="relative bg-[#f3ecfd] bg-[url('/landing/features-bg.webp')] bg-[length:100%_100%] bg-no-repeat px-4 pb-8 pt-5 sm:px-6 lg:-mt-1 lg:px-[10.5%] lg:pb-[1.6%] lg:pt-[1.2%]"
      >
        <div className="mx-auto grid max-w-[85rem] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {m.features.map((feature, index) => {
            const icon = ["f-book", "f-bars", "f-brain", "f-layers"][index] ?? "f-book";
            return (
              <div key={feature.title} className="space-y-1.5 rounded-3xl bg-white/95 px-5 py-5 text-center shadow-[0_8px_24px_rgba(76,29,149,0.12)]">
                <Pic name={icon} className="mx-auto h-14 w-14" />
                <h3 className="text-xl font-extrabold text-indigo-950">{feature.title}</h3>
                <p className="leading-relaxed text-gray-700">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Facts on the purple patterned band */}
      <section className="bg-[#4a0f8f] bg-[url('/landing/band.webp')] bg-[length:100%_100%] bg-no-repeat px-4 py-7 text-white lg:py-[2.1%]">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-y-5 md:grid-cols-4 md:divide-x md:divide-x-reverse md:divide-white/25">
          {(textCount ? [{ value: String(textCount), label: m.textsLabel(textCount) }, ...m.facts.slice(1)] : m.facts).map((fact, index) => {
            const Icon = (textCount ? [BookOpen, Users, Layers, BarChart3] : [BarChart3, Users, Layers, BookOpen])[index] ?? BookOpen;
            return (
              <div key={fact.label} className="flex items-center justify-center gap-3">
                <Icon className="h-11 w-11 shrink-0" strokeWidth={1.75} />
                <div>
                  <p className="text-3xl font-extrabold leading-none">
                    <bdi dir="ltr">{fact.value}</bdi>
                  </p>
                  <p className="mt-1 text-sm text-violet-100">{fact.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Audiences + steps */}
      <section className="mx-auto grid max-w-[100rem] items-start gap-8 px-4 py-10 sm:px-6 lg:px-8 xl:grid-cols-[1.3fr_1fr]">
        <div id="about-siraj" className="space-y-5">
          <SectionHead icon="users-2">{m.forWhom}</SectionHead>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {m.audiences.map((audience, index) => (
              <div key={audience.title} className="flex items-end gap-3 overflow-hidden rounded-3xl bg-white pe-4 ps-3 pt-3 shadow-[0_8px_24px_rgba(76,29,149,0.12)] md:flex-col-reverse md:items-center md:gap-2 md:px-5 md:pt-5">
                <img
                  src={`/landing/${["student", "teacher", "lead"][index]}.webp`}
                  alt=""
                  className="h-24 w-auto shrink-0 object-contain object-bottom md:h-28"
                />
                <div className="min-w-0 flex-1 self-center pb-3 text-start md:pb-0 md:text-center">
                  <h3 className="text-xl font-extrabold text-violet-700">{audience.title}</h3>
                  <p className="text-[15px] leading-relaxed text-gray-700">{audience.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div id="schools" className="space-y-4">
          <SectionHead icon="school">{m.stepsTitle}</SectionHead>
          <ol className="flex flex-col items-stretch gap-4 rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-[0_8px_24px_rgba(76,29,149,0.08)] sm:flex-row sm:items-start">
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

/** The introduction film, loaded only when the visitor asks for it. */
function VideoModal({ title, onClose }: { title: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="relative w-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute -top-12 end-0 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-800 hover:bg-white"
        >
          <X className="h-5 w-5" />
        </button>
        <video
          src="/video/siraj-intro.mp4"
          poster="/video/siraj-intro.jpg"
          controls
          autoPlay
          playsInline
          preload="none"
          className="aspect-video w-full rounded-2xl bg-black shadow-2xl"
        />
      </div>
    </div>
  );
}
