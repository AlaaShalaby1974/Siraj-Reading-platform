import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Suspense, lazy, useEffect, useState } from "react";
import { AboutUs } from "./components/AboutUs";
import { Footer } from "./components/Footer";
import { LegalView, useLegalPage } from "./components/Legal";
import { Landing, LandingNav, SignInButton } from "./components/Landing";
import { Logo } from "./components/Logo";
import { SignIn } from "./components/SignIn";
import { Card, Spinner, gradientText, primaryButton } from "./components/ui";
import { signOut } from "./lib/actions";
import { sessionQueryOptions } from "./lib/data";
import type { Session } from "./lib/domain";
import { useMessages } from "./lib/messages";
import { supabase } from "./lib/supabase";
import { ConfirmHost, Modal } from "./components/ui";

// The signed-in areas load only after sign-in, so visitors to the public pages download far less.
const StaffApp = lazy(() => import("./staff/StaffApp").then((mod) => ({ default: mod.StaffApp })));
const StudentApp = lazy(() => import("./student/StudentApp").then((mod) => ({ default: mod.StudentApp })));
const FirstPassword = lazy(() => import("./student/StudentApp").then((mod) => ({ default: mod.FirstPassword })));
const StudentTopBar = lazy(() => import("./student/StudentShell").then((mod) => ({ default: mod.StudentTopBar })));
const pageFallback = (
  <div className="flex justify-center py-24">
    <Spinner />
  </div>
);

export default function App() {
  const m = useMessages();
  const queryClient = useQueryClient();
  const session = useQuery(sessionQueryOptions);
  const [page, setPage] = useState<"home" | "about">("home");
  const [signInOpen, setSignInOpen] = useState(false);
  const [legal, closeLegal] = useLegalPage();
  const goHome = () => {
    if (legal) closeLegal();
    setPage("home");
  };

  // A sign-in, sign-out or password change elsewhere (another tab included) reads the session again;
  // signing out also forgets everything read under the previous person.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") queryClient.clear();
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        void queryClient.invalidateQueries({ queryKey: ["session"] });
      }
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  // Every tab shares one sign-in. When another tab signs in as someone else (or signs out),
  // this tab reloads, so it never shows one person while sending as another.
  useEffect(() => {
    let current: string | null = null;
    void supabase.auth.getSession().then(({ data }) => {
      current = data.session?.user.id ?? null;
    });
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "siraj-auth") return;
      let next: string | null = null;
      try {
        next = event.newValue ? ((JSON.parse(event.newValue) as { user?: { id?: string } }).user?.id ?? null) : null;
      } catch {
        return;
      }
      if (next !== current) window.location.reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const signedIn: Session | null = session.data ?? null;
  const name =
    signedIn?.kind === "student" ? (signedIn.student?.displayName ?? "") : signedIn?.kind === "staff" ? signedIn.fullName || (signedIn.email ?? "") : "";

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-orange-50 via-white to-blue-50 font-siraj text-gray-900" dir="rtl" lang="ar">
      <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/90 shadow-sm backdrop-blur-lg">
        <div
          className={`mx-auto flex h-20 items-center justify-between gap-3 ${
            signedIn ? "max-w-none pe-4 ps-3 sm:pe-6 lg:ps-4" : "max-w-none px-5 sm:px-8 lg:px-10"
          }`}
        >
          <button type="button" onClick={goHome} className="flex items-center gap-3 transition-opacity hover:opacity-80">
            <Logo />
            <div className="text-start">
              <p className={`text-2xl font-bold ${gradientText}`}>{m.siraj.name}</p>
              {signedIn?.kind !== "student" ? (
                <p className="hidden text-xs leading-tight text-gray-600 sm:block">
                  {m.site.platform}
                  <span className="block text-[10px] tracking-wide text-gray-400" dir="ltr">
                    SIRAJ Reading Platform
                  </span>
                </p>
              ) : (
                <p className="hidden text-xs text-gray-600 sm:block">{m.siraj.tagline}</p>
              )}
            </div>
          </button>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            {!signedIn ? (
              page === "home" && !legal ? (
                <>
                  <LandingNav />
                  <SignInButton onClick={() => setSignInOpen(true)} />
                </>
              ) : (
                <button type="button" onClick={goHome} className="text-sm font-bold text-violet-700 hover:underline">
                  {m.site.home}
                </button>
              )
            ) : (
              <>
                {signedIn.kind === "student" && signedIn.student ? (
                  <Suspense fallback={null}>
                    <StudentTopBar student={signedIn.student} />
                  </Suspense>
                ) : name ? (
                  <div className="hidden items-center gap-2 rounded-full bg-gradient-to-l from-orange-100 to-blue-100 px-4 py-2 sm:flex">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-blue-500 text-sm font-bold text-white">
                      {name.trim().charAt(0)}
                    </span>
                    <span className="text-sm font-medium text-gray-700">{name}</span>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  aria-label={m.site.signOut}
                  title={m.site.signOut}
                  className="flex shrink-0 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium whitespace-nowrap text-red-700 transition-colors hover:bg-red-100 sm:px-4"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">{m.site.signOut}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {legal ? (
          <LegalView page={legal} onBack={closeLegal} />
        ) : session.isPending ? (
          <Spinner />
        ) : session.isError ? (
          <div className="mx-auto max-w-md px-4 py-16">
            <Card className="space-y-4 text-center">
              <p>{m.site.loadFailed}</p>
              <button type="button" className={primaryButton} onClick={() => void session.refetch()}>
                {m.site.retry}
              </button>
            </Card>
          </div>
        ) : signedIn?.kind === "student" ? (
          <div className="w-full pe-4 ps-4 sm:pe-6 lg:pe-6 lg:ps-0">
            <Suspense fallback={pageFallback}>
              <StudentApp userId={signedIn.userId} student={signedIn.student} />
            </Suspense>
          </div>
        ) : signedIn?.kind === "staff" && signedIn.mustChangePassword ? (
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Suspense fallback={pageFallback}>
              <FirstPassword userId={signedIn.userId} staff />
            </Suspense>
          </div>
        ) : signedIn?.kind === "staff" ? (
          <div className="w-full py-6 pe-4 ps-4 sm:pe-6 lg:pe-6 lg:ps-0">
            <Suspense fallback={pageFallback}>
              <StaffApp
                userId={signedIn.userId}
                fullName={signedIn.fullName}
                memberships={signedIn.memberships}
                isEditor={signedIn.isEditor}
              />
            </Suspense>
          </div>
        ) : page === "about" ? (
          <AboutUs />
        ) : (
          <>
            <Landing onSignIn={() => setSignInOpen(true)} />
            {signInOpen ? (
              <Modal title={m.site.signIn.submit} onClose={() => setSignInOpen(false)}>
                <SignIn
                  onSignedIn={() => {
                    setSignInOpen(false);
                    void queryClient.invalidateQueries({ queryKey: ["session"] });
                  }}
                />
              </Modal>
            ) : null}
          </>
        )}
      </main>
      {/* Students on a phone have a fixed tab bar at the bottom; keep the footer clear of it. */}
      <div className={signedIn?.kind === "student" ? "bg-[#1e0b46] pb-20 lg:pb-0" : ""}>
      <Footer
        onHome={
          signedIn
            ? undefined
            : (section) => {
                if (legal) closeLegal();
                setPage("home");
                window.setTimeout(() => document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
              }
        }
      />
      </div>
      <ConfirmHost />
    </div>
  );
}
