import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import { toast } from "sonner";
import { BookReader } from "./BookReader";
import { Id } from "../../convex/_generated/dataModel";

export function BookLibrary() {
  const books = useQuery(api.books.list);
  const [selectedLevel, setSelectedLevel] = useState<string>("الكل");
  const [selectedCategory, setSelectedCategory] = useState<string>("الكل");
  const [readingBookId, setReadingBookId] = useState<Id<"books"> | null>(null);

  const levels = ["الكل", "روضة", "ابتدائي-أول", "ابتدائي-ثاني", "ابتدائي-ثالث", "متوسط", "ثانوي"];
  const categories = ["الكل", "قصص مصورة", "كتب تعليمية", "روايات", "علوم", "تاريخ"];

  if (books === undefined) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent"></div>
      </div>
    );
  }

  const filteredBooks = books.filter(book => {
    const levelMatch = selectedLevel === "الكل" || book.readingLevel === selectedLevel;
    const categoryMatch = selectedCategory === "الكل" || book.category === selectedCategory;
    return levelMatch && categoryMatch;
  });

  if (books.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gradient-to-br from-orange-100 to-blue-100 flex items-center justify-center">
          <svg className="w-12 h-12 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">المكتبة قيد الإنشاء</h3>
        <p className="text-gray-600 mb-6 max-w-md mx-auto">
          نعمل على إضافة مئات الكتب العربية الرائعة قريباً!
        </p>
      </div>
    );
  }

  return (
    <>
      <div>
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">المكتبة الرقمية</h2>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">المستوى القرائي</label>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all bg-white"
              >
                {levels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">التصنيف</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 outline-none transition-all bg-white"
              >
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredBooks.map((book) => (
            <BookCard 
              key={book._id} 
              book={book}
              onRead={() => setReadingBookId(book._id)}
            />
          ))}
        </div>

        {filteredBooks.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600">لا توجد كتب تطابق الفلاتر المحددة</p>
          </div>
        )}
      </div>

      {readingBookId && (
        <BookReader
          bookId={readingBookId}
          onClose={() => setReadingBookId(null)}
        />
      )}
    </>
  );
}

function BookCard({ book, onRead }: { book: any; onRead: () => void }) {
  const updateProgress = useMutation(api.readingProgress.updateProgress);
  const progress = useQuery(api.readingProgress.getBookProgress, { bookId: book._id });

  const handleStartReading = async () => {
    try {
      await updateProgress({
        bookId: book._id,
        currentPage: progress?.currentPage || 1,
        totalPages: book.pages,
      });
      onRead();
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const progressPercentage = progress ? Math.round((progress.currentPage / progress.totalPages) * 100) : 0;

  return (
    <div className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border-2 border-gray-100 hover:border-orange-200">
      <div className="relative h-64 bg-gradient-to-br from-orange-100 to-blue-100 overflow-hidden">
        <img
          src={book.coverImage}
          alt={book.title}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-semibold text-orange-600">
          {book.readingLevel}
        </div>
        {progress && (
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-gray-200">
            <div
              className="h-full bg-gradient-to-l from-orange-500 to-blue-500 transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        )}
      </div>

      <div className="p-5">
        <div className="mb-2">
          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
            {book.category}
          </span>
        </div>

        <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-orange-600 transition-colors">
          {book.title}
        </h3>

        <p className="text-sm text-gray-600 mb-1">بقلم: {book.author}</p>
        <p className="text-xs text-gray-500 mb-4">{book.pages} صفحة</p>

        {progress ? (
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">التقدم</span>
              <span className="font-bold text-orange-600">{progressPercentage}%</span>
            </div>
            <button
              onClick={handleStartReading}
              className="w-full px-4 py-3 bg-gradient-to-l from-orange-500 to-blue-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all hover:scale-105"
            >
              متابعة القراءة
            </button>
          </div>
        ) : (
          <button
            onClick={handleStartReading}
            className="w-full px-4 py-3 bg-gradient-to-l from-orange-600 to-orange-500 text-white font-semibold rounded-xl hover:shadow-lg transition-all hover:scale-105"
          >
            ابدأ القراءة
          </button>
        )}
      </div>
    </div>
  );
}
