/** The public «من نحن» page. No outside images: the picture is a file of this site. */
import { AboutContent } from "./AboutContent";

export function AboutUs() {
  return (
    <div className="bg-gradient-to-b from-violet-50/60 to-white">
      <section className="relative mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-violet-50 shadow-[0_8px_30px_rgba(76,29,149,0.12)] lg:h-[172px]">
          <picture>
            <source media="(min-width: 1024px) and (max-width: 1599px)" srcSet="/header-banner-laptop.webp" />
            <img src="/header-banner.webp" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-right lg:object-left" />
          </picture>
          <div className="relative flex min-h-[160px] flex-col justify-center gap-1 px-8 lg:h-full lg:min-h-0 lg:w-fit lg:pe-28 lg:[text-shadow:0_0_10px_rgba(255,255,255,1),0_0_18px_rgba(255,255,255,0.9)]">
            <h1 className="text-4xl font-extrabold text-indigo-950">من نحن</h1>
            <p className="text-lg text-gray-600">تعرّف على منصة سراج للقراءة</p>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <AboutContent />
      </div>
    </div>
  );
}
