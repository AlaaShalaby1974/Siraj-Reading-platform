import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { BookLibrary } from "./components/BookLibrary";
import { BookManagement } from "./components/BookManagement";
import { Hero } from "./components/Hero";
import { Features } from "./components/Features";
import { Stats } from "./components/Stats";
import { Achievements } from "./components/Achievements";
import { Footer } from "./components/Footer";
import { AboutUs } from "./components/AboutUs";
import { Logo } from "./components/Logo";
import { SeedBooksButton } from "./components/SeedBooksButton";
import { useState } from "react";

export default function App() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const [currentPage, setCurrentPage] = useState<"home" | "about" | "manage">("home");

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-orange-50 via-white to-blue-50" dir="rtl" lang="ar">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-orange-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <button onClick={() => setCurrentPage("home")} className="flex items-center gap-3 hover:opacity-80 transition-opacity group">
                <Logo />
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-l from-orange-600 to-blue-600 bg-clip-text text-transparent">
                    سراج
                  </h1>
                  <p className="text-xs text-gray-600">نقرأ لنضيء العقول</p>
                </div>
              </button>
            </div>
            
            <div className="flex items-center gap-6">
              <nav className="hidden md:flex items-center gap-6">
                <button
                  onClick={() => setCurrentPage("home")}
                  className={`text-sm font-medium transition-colors ${
                    currentPage === "home"
                      ? "text-orange-600"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  الرئيسية
                </button>
                <button
                  onClick={() => setCurrentPage("about")}
                  className={`text-sm font-medium transition-colors ${
                    currentPage === "about"
                      ? "text-orange-600"
                      : "text-gray-600 hover:text-orange-600"
                  }`}
                >
                  من نحن
                </button>
                <Authenticated>
                  <button
                    onClick={() => setCurrentPage("manage")}
                    className={`text-sm font-medium transition-colors ${
                      currentPage === "manage"
                        ? "text-orange-600"
                        : "text-gray-600 hover:text-orange-600"
                    }`}
                  >
                    إدارة الكتب
                  </button>
                </Authenticated>
              </nav>
              
              {loggedInUser && (
                <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-l from-orange-100 to-blue-100 rounded-full">
                  <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                    {loggedInUser.name?.[0] || loggedInUser.email?.[0] || "م"}
                  </div>
                  <span className="text-sm font-medium text-gray-700">
                    {loggedInUser.name || loggedInUser.email}
                  </span>
                </div>
              )}
              <Authenticated>
                <SignOutButton />
              </Authenticated>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {currentPage === "about" ? (
          <AboutUs />
        ) : currentPage === "manage" ? (
          <Authenticated>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="mb-6">
                <SeedBooksButton />
              </div>
              <BookManagement />
            </div>
          </Authenticated>
        ) : (
          <>
            <Authenticated>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Stats />
                <Achievements />
                <BookLibrary />
              </div>
            </Authenticated>

            <Unauthenticated>
              <Hero />
              <Features />
              <div className="py-16 bg-gradient-to-b from-white to-orange-50">
                <div className="max-w-md mx-auto px-4">
                  <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">ابدأ رحلتك الآن</h2>
                    <p className="text-gray-600">سجّل دخولك للوصول إلى المكتبة الرقمية</p>
                  </div>
                  <SignInForm />
                </div>
              </div>
            </Unauthenticated>
          </>
        )}
      </main>

      <Footer />
      <Toaster position="top-center" />
    </div>
  );
}
