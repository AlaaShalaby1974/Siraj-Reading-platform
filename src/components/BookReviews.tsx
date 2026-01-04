import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

interface BookReviewsProps {
  bookId: Id<"books">;
}

export function BookReviews({ bookId }: BookReviewsProps) {
  const reviews = useQuery(api.reviews.getBookReviews, { bookId });
  const addReview = useMutation(api.reviews.addReview);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addReview({ bookId, rating, comment });
      toast.success("تم إضافة تقييمك بنجاح! ⭐");
      setComment("");
      setRating(5);
      setShowForm(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  if (reviews === undefined) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-pulse text-orange-600">جاري التحميل...</div>
      </div>
    );
  }

  const averageRating = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">التقييمات والمراجعات</h3>
          {reviews.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    className={`text-2xl ${
                      star <= averageRating ? "text-yellow-500" : "text-gray-300"
                    }`}
                  >
                    ⭐
                  </span>
                ))}
              </div>
              <span className="text-gray-600">
                {averageRating.toFixed(1)} ({reviews.length} تقييم)
              </span>
            </div>
          )}
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-6 py-3 bg-gradient-to-l from-orange-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all hover:scale-105"
        >
          {showForm ? "إلغاء" : "+ أضف تقييمك"}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-2xl shadow-xl p-6 border border-orange-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                التقييم
              </label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`text-3xl transition-transform hover:scale-110 ${
                      star <= rating ? "text-yellow-500" : "text-gray-300"
                    }`}
                  >
                    ⭐
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                تعليقك
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
                rows={4}
                placeholder="شارك رأيك في الكتاب..."
                required
              />
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3 bg-gradient-to-l from-orange-600 to-blue-600 text-white font-semibold rounded-lg hover:shadow-xl transition-all hover:scale-105"
            >
              نشر التقييم
            </button>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orange-100 flex items-center justify-center">
              <span className="text-4xl">⭐</span>
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              لا توجد تقييمات بعد
            </h4>
            <p className="text-gray-600">كن أول من يقيّم هذا الكتاب!</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div
              key={review._id}
              className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                    {review.userName[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{review.userName}</p>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className={`text-sm ${
                            star <= review.rating ? "text-yellow-500" : "text-gray-300"
                          }`}
                        >
                          ⭐
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <span className="text-sm text-gray-500">
                  {new Date(review._creationTime).toLocaleDateString("ar-SA")}
                </span>
              </div>
              <p className="text-gray-700 leading-relaxed">{review.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
