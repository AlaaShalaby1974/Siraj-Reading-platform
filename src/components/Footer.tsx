/** The site footer: what Siraj is and real links only (sections of the home page, privacy, terms). */
export function Footer({ onHome }: { onHome?: (section: string) => void }) {
  const link = "text-violet-200 transition-colors hover:text-amber-300";
  return (
    <footer className="bg-gradient-to-b from-[#2e1065] to-[#1e0b46] py-12 text-white print:hidden">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-10 grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-lg">
                <img
                  src="/lantern.png"
                  alt=""
                  className="h-10 w-8 object-contain"
                />
              </div>
              <div>
                <h3 className="text-2xl font-bold">سراج</h3>
                <p className="text-sm text-violet-300">منصة سراج للقراءة</p>
              </div>
            </div>
            <p className="max-w-md leading-relaxed text-violet-200">
              منصة تعليمية رقمية تنمّي مهارات القراءة والفهم والتحليل لدى
              المتعلمين، وتدعم المدارس في بناء عادة القراءة.
            </p>
          </div>
          {onHome ? (
            <div>
              <h4 className="mb-4 text-lg font-bold">المنصة</h4>
              <ul className="space-y-3">
                <li>
                  <button
                    type="button"
                    className={link}
                    onClick={() => onHome("about-siraj")}
                  >
                    عن سراج
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={link}
                    onClick={() => onHome("features")}
                  >
                    الميزات
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={link}
                    onClick={() => onHome("schools")}
                  >
                    للمدارس
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className={link}
                    onClick={() => onHome("faq")}
                  >
                    الأسئلة الشائعة
                  </button>
                </li>
              </ul>
            </div>
          ) : (
            <div />
          )}
          <div>
            <h4 className="mb-4 text-lg font-bold">الخصوصية</h4>
            <ul className="space-y-3">
              <li>
                <a href="#/privacy" className={link}>
                  سياسة الخصوصية
                </a>
              </li>
              <li>
                <a href="#/terms" className={link}>
                  شروط الاستخدام
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 pt-6 text-center text-sm text-violet-300">
          © {new Date().getFullYear()} منصة سراج للقراءة. جميع الحقوق محفوظة.
        </div>
      </div>
    </footer>
  );
}
