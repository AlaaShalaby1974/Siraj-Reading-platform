import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function Stats() {
  const progress = useQuery(api.readingProgress.getUserProgress);
  const stats = useQuery(api.readingProgress.getUserStats);

  if (!progress || !stats) {
    return null;
  }

  const totalBooks = progress.length;
  const completedBooks = progress.filter(p => p.completed).length;
  const inProgress = totalBooks - completedBooks;

  return (
    <div className="mb-12">
      <h2 className="text-3xl font-bold text-gray-900 mb-6">إحصائياتك</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-orange-100 text-sm font-medium">الكتب المكتملة</span>
            <svg className="w-8 h-8 text-orange-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="text-4xl font-bold">{stats.totalBooksRead}</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-blue-100 text-sm font-medium">قيد القراءة</span>
            <svg className="w-8 h-8 text-blue-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="text-4xl font-bold">{inProgress}</div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-green-100 text-sm font-medium">إجمالي الصفحات</span>
            <svg className="w-8 h-8 text-green-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="text-4xl font-bold">{stats.totalPagesRead}</div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-purple-100 text-sm font-medium">سلسلة القراءة 🔥</span>
            <svg className="w-8 h-8 text-purple-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div className="text-4xl font-bold">{stats.currentStreak}</div>
          <p className="text-purple-100 text-xs mt-1">أيام متتالية</p>
        </div>
      </div>
    </div>
  );
}
