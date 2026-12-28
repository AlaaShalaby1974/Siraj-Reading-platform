/** «من نحن»: who Siraj is. Shared by the public site and the staff dashboard. Text lives in messages.ts. */
import { BarChart3, BookOpen, Binoculars, BrainCircuit, Check, ClipboardList, Gem, GraduationCap, Layers, ShieldCheck, Star, Target } from "lucide-react";
import { useMessages } from "@/lib/messages";

const FEATURE_ICONS = [GraduationCap, Layers, ClipboardList, BrainCircuit, BarChart3, ShieldCheck];

export function AboutContent() {
  const m = useMessages().about;
  return (
    <div className="space-y-10">
      <section className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-violet-100 bg-white p-6 shadow-[0_8px_30px_rgba(76,29,149,0.08)] lg:grid-cols-[1.4fr_1fr] lg:p-8">
        <div className="space-y-6">
          <h2 className="flex items-center gap-3 text-3xl font-extrabold text-indigo-950">
            <BookOpen className="h-9 w-9 text-violet-600" />
            {m.title}
          </h2>
          <p className="text-lg leading-loose text-gray-700">{m.intro}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Pillar icon={Binoculars} title={m.vision.title} tone="from-violet-50 to-white border-violet-100">
              <p>{m.vision.body}</p>
            </Pillar>
            <Pillar icon={Target} title={m.mission.title} tone="from-amber-50 to-white border-amber-100">
              <p>{m.mission.body}</p>
            </Pillar>
            <Pillar icon={Gem} title={m.values.title} tone="from-violet-50 to-white border-violet-100">
              <ul className="space-y-1.5">
                {m.values.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-4 w-4 shrink-0 text-violet-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </Pillar>
          </div>
        </div>
        <img
          src="/about/library.webp"
          alt={m.imageAlt}
          className="order-first h-full max-h-[420px] w-full rounded-3xl object-cover shadow-lg lg:order-last"
        />
      </section>

      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="h-px flex-1 bg-gradient-to-l from-violet-300 to-transparent" />
          <h3 className="flex items-center gap-2 rounded-full bg-violet-100 px-6 py-2 text-xl font-extrabold text-indigo-950">
            <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
            {m.featuresTitle}
          </h3>
          <span className="h-px flex-1 bg-gradient-to-r from-violet-300 to-transparent" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {m.features.map((feature, index) => {
            const Icon = FEATURE_ICONS[index] ?? Star;
            return (
              <div key={feature.title} className="rounded-2xl border border-gray-100 bg-white p-5 text-center shadow-sm transition-shadow hover:shadow-md">
                <Icon className="mx-auto mb-3 h-10 w-10 text-violet-600" strokeWidth={1.6} />
                <h4 className="mb-1.5 font-extrabold text-indigo-950">{feature.title}</h4>
                <p className="text-sm leading-relaxed text-gray-600">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Pillar({ icon: Icon, title, tone, children }: { icon: typeof Star; title: string; tone: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl border bg-gradient-to-b p-5 text-sm leading-relaxed text-gray-700 ${tone}`}>
      <h3 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-indigo-950">
        <Icon className="h-6 w-6 text-violet-600" />
        {title}
      </h3>
      {children}
    </div>
  );
}
