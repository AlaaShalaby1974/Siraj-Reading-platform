import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

interface BookReaderProps {
  bookId: Id<"books">;
  onClose: () => void;
}

export function BookReader({ bookId, onClose }: BookReaderProps) {
  const book = useQuery(api.books.getById, { bookId });
  const progress = useQuery(api.readingProgress.getBookProgress, { bookId });
  const updateProgress = useMutation(api.readingProgress.updateProgress);

  const [currentPage, setCurrentPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (progress) {
      setCurrentPage(progress.currentPage);
    }
  }, [progress]);

  useEffect(() => {
    // Auto-save progress every 10 seconds
    const interval = setInterval(() => {
      if (book) {
        saveProgress();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [currentPage, book]);

  const saveProgress = async () => {
    if (!book) return;
    
    try {
      await updateProgress({
        bookId,
        currentPage,
        totalPages: book.pages,
      });
    } catch (error) {
      // Silent save - don't show error toast
      console.error("Failed to save progress:", error);
    }
  };

  const handleNextPage = async () => {
    if (!book) return;
    
    if (currentPage < book.pages) {
      const newPage = currentPage + 1;
      setCurrentPage(newPage);
      
      try {
        await updateProgress({
          bookId,
          currentPage: newPage,
          totalPages: book.pages,
        });

        if (newPage === book.pages) {
          toast.success("🎉 أحسنت! أكملت قراءة الكتاب!");
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "حدث خطأ";
        toast.error(message);
      }
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageJump = (page: number) => {
    if (page >= 1 && page <= (book?.pages || 1)) {
      setCurrentPage(page);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  if (book === undefined) {
    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center">
        <div className="text-white text-center">
          <p className="text-xl mb-4">الكتاب غير موجود</p>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-orange-600 text-white rounded-xl hover:bg-orange-700"
          >
            العودة
          </button>
        </div>
      </div>
    );
  }

  const progressPercentage = Math.round((currentPage / book.pages) * 100);

  return (
    <div className="fixed inset-0 bg-gradient-to-b from-gray-900 to-black z-50 flex flex-col">
      {/* Header */}
      <div className="bg-black/50 backdrop-blur-lg border-b border-gray-700 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors flex items-center justify-center text-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div className="hidden sm:block">
              <h2 className="text-white font-bold text-lg">{book.title}</h2>
              <p className="text-gray-400 text-sm">بقلم: {book.author}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-gray-800 rounded-full">
              <span className="text-white text-sm font-medium">
                صفحة {currentPage} من {book.pages}
              </span>
            </div>

            <button
              onClick={toggleFullscreen}
              className="w-10 h-10 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors flex items-center justify-center text-white"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="max-w-7xl mx-auto mt-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-orange-500 to-blue-500 transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
            <span className="text-white text-sm font-medium min-w-[3rem] text-left">
              {progressPercentage}%
            </span>
          </div>
        </div>
      </div>

      {/* Book Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          {/* Book Page Display */}
          <div className="bg-gradient-to-br from-orange-50 to-blue-50 rounded-3xl shadow-2xl p-8 sm:p-12 min-h-[600px] relative">
            {/* Page Number Top */}
            <div className="absolute top-6 left-6 text-gray-400 text-sm font-medium">
              {currentPage}
            </div>

            {/* Book Cover on First Page */}
            {currentPage === 1 && (
              <div className="flex flex-col items-center justify-center h-full">
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-64 h-96 object-cover rounded-2xl shadow-2xl mb-8"
                />
                <h1 className="text-4xl font-bold text-gray-900 mb-4 text-center">
                  {book.title}
                </h1>
                <p className="text-xl text-gray-600 mb-2">بقلم: {book.author}</p>
                <div className="flex gap-3 mt-4">
                  <span className="px-4 py-2 bg-orange-100 text-orange-700 rounded-full text-sm font-medium">
                    {book.category}
                  </span>
                  <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                    {book.readingLevel}
                  </span>
                </div>
              </div>
            )}

            {/* Book Description on Second Page */}
            {currentPage === 2 && (
              <div className="prose prose-lg max-w-none">
                <h2 className="text-3xl font-bold text-gray-900 mb-6">عن الكتاب</h2>
                <p className="text-xl text-gray-700 leading-relaxed">
                  {book.description}
                </p>
                <div className="mt-8 p-6 bg-white rounded-2xl shadow-lg">
                  <h3 className="text-xl font-bold text-gray-900 mb-4">معلومات الكتاب</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">المؤلف:</span>
                      <span className="font-semibold text-gray-900">{book.author}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">عدد الصفحات:</span>
                      <span className="font-semibold text-gray-900">{book.pages}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">سنة النشر:</span>
                      <span className="font-semibold text-gray-900">{book.publishedYear}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">الفئة العمرية:</span>
                      <span className="font-semibold text-gray-900">{book.ageGroup} سنوات</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Content Pages (3 onwards) */}
            {currentPage > 2 && (
              <div className="prose prose-lg max-w-none">
                <div className="text-xl text-gray-800 leading-relaxed space-y-6">
                  <p>
                    هذه صفحة رقم {currentPage} من الكتاب. في التطبيق الفعلي، سيتم عرض محتوى الكتاب الحقيقي هنا.
                  </p>
                  <p>
                    يمكن إضافة النصوص، الصور، والرسومات التوضيحية لكل صفحة من صفحات الكتاب.
                  </p>
                  <div className="bg-white p-6 rounded-2xl shadow-lg my-8">
                    <p className="text-gray-700 italic">
                      "القراءة تفتح أبواب المعرفة وتنير العقول"
                    </p>
                  </div>
                  <p>
                    استمتع بالقراءة واستكشف عالم المعرفة الواسع!
                  </p>
                </div>
              </div>
            )}

            {/* Page Number Bottom */}
            <div className="absolute bottom-6 right-6 text-gray-400 text-sm font-medium">
              {currentPage}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="bg-black/50 backdrop-blur-lg border-t border-gray-700 px-4 sm:px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className="px-6 py-3 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            السابق
          </button>

          {/* Page Jump */}
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max={book.pages}
              value={currentPage}
              onChange={(e) => handlePageJump(parseInt(e.target.value) || 1)}
              className="w-20 px-3 py-2 bg-gray-800 text-white text-center rounded-lg border-2 border-gray-700 focus:border-orange-500 outline-none"
            />
            <span className="text-gray-400 text-sm">/ {book.pages}</span>
          </div>

          <button
            onClick={handleNextPage}
            disabled={currentPage === book.pages}
            className="px-6 py-3 bg-gradient-to-l from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 disabled:from-gray-900 disabled:to-gray-900 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-all flex items-center gap-2"
          >
            التالي
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
