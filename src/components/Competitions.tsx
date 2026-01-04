import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

export function Competitions() {
  const competitions = useQuery(api.competitions.getActiveCompetitions);
  const userCompetitions = useQuery(api.competitions.getUserCompetitions);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedCompetition, setSelectedCompetition] = useState<Id<"competitions"> | null>(null);

  const createCompetition = useMutation(api.competitions.createCompetition);
  const joinCompetition = useMutation(api.competitions.joinCompetition);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    durationDays: 7,
    competitionType: "most_pages",
    prize: "",
    minParticipants: 2,
  });

  const handleCreateCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createCompetition(formData);
      toast.success("تم إنشاء المسابقة بنجاح! 🏆");
      setShowCreateForm(false);
      setFormData({
        title: "",
        description: "",
        durationDays: 7,
        competitionType: "most_pages",
        prize: "",
        minParticipants: 2,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const handleJoinCompetition = async (competitionId: Id<"competitions">) => {
    try {
      await joinCompetition({ competitionId });
      toast.success("انضممت للمسابقة بنجاح! 🎯");
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const leaderboard = useQuery(
    api.competitions.getCompetitionLeaderboard,
    selectedCompetition ? { competitionId: selectedCompetition } : "skip"
  );

  if (competitions === undefined || userCompetitions === undefined) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-orange-600 text-lg">جاري التحميل...</div>
      </div>
    );
  }

  const competitionTypes = {
    most_pages: "أكثر صفحات مقروءة",
    most_books: "أكثر كتب منتهية",
    fastest_reader: "أسرع قارئ",
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">مسابقات القراءة</h2>
          <p className="text-gray-600">تنافس مع القراء وأثبت مهاراتك</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="px-6 py-3 bg-gradient-to-l from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all hover:scale-105"
        >
          {showCreateForm ? "إلغاء" : "+ إنشاء مسابقة"}
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-purple-100">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">إنشاء مسابقة جديدة</h3>
          <form onSubmit={handleCreateCompetition} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                عنوان المسابقة
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                placeholder="مثال: تحدي القراءة الأسبوعي"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                نوع المسابقة
              </label>
              <select
                value={formData.competitionType}
                onChange={(e) => setFormData({ ...formData, competitionType: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
              >
                <option value="most_pages">أكثر صفحات مقروءة</option>
                <option value="most_books">أكثر كتب منتهية</option>
                <option value="fastest_reader">أسرع قارئ</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                مدة المسابقة (بالأيام)
              </label>
              <input
                type="number"
                value={formData.durationDays}
                onChange={(e) =>
                  setFormData({ ...formData, durationDays: parseInt(e.target.value) })
                }
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                min="1"
                max="30"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الجائزة
              </label>
              <input
                type="text"
                value={formData.prize}
                onChange={(e) => setFormData({ ...formData, prize: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                placeholder="مثال: شهادة تقدير + 500 نقطة"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الوصف
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                rows={3}
                placeholder="اكتب وصفاً للمسابقة..."
                required
              />
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3 bg-gradient-to-l from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:shadow-xl transition-all hover:scale-105"
            >
              إنشاء المسابقة
            </button>
          </form>
        </div>
      )}

      {userCompetitions.length > 0 && (
        <div>
          <h3 className="text-2xl font-bold text-gray-900 mb-4">مسابقاتي</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userCompetitions.map((comp) => (
              <div
                key={comp._id}
                className="bg-gradient-to-l from-purple-50 to-pink-50 rounded-xl p-6 border-2 border-purple-200"
              >
                <div className="flex items-start justify-between mb-3">
                  <h4 className="text-lg font-bold text-gray-900">{comp.title}</h4>
                  <span className="px-3 py-1 bg-purple-600 text-white text-xs font-bold rounded-full">
                    المركز #{comp.userRank}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{comp.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    نقاطك: <span className="font-bold text-purple-600">{comp.userScore}</span>
                  </span>
                  <button
                    onClick={() => setSelectedCompetition(comp._id)}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    عرض التفاصيل →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-2xl font-bold text-gray-900 mb-4">المسابقات النشطة</h3>
        {competitions.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-purple-100 flex items-center justify-center">
              <span className="text-5xl">🏆</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">لا توجد مسابقات حالياً</h3>
            <p className="text-gray-600 mb-6">كن أول من ينشئ مسابقة قراءة!</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-6 py-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors"
            >
              إنشاء مسابقة الآن
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {competitions.map((comp) => (
              <div
                key={comp._id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all p-6 border border-purple-100 hover:-translate-y-1"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-1">{comp.title}</h3>
                    <p className="text-sm text-purple-600 font-medium">
                      {competitionTypes[comp.competitionType as keyof typeof competitionTypes]}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 px-3 py-1 bg-purple-100 rounded-full">
                    <span className="text-sm font-medium text-purple-700">
                      {comp.participantCount}
                    </span>
                    <span className="text-purple-600">👥</span>
                  </div>
                </div>

                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{comp.description}</p>

                <div className="mb-4 p-3 bg-gradient-to-l from-yellow-50 to-orange-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">
                    🎁 الجائزة: {comp.prize}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="text-xs text-gray-600">
                    ينتهي في: {Math.ceil((comp.endDate - Date.now()) / (1000 * 60 * 60 * 24))} يوم
                  </div>
                  <button
                    onClick={() => handleJoinCompetition(comp._id)}
                    className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    انضم
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedCompetition && leaderboard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex items-start justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-900">لوحة المتصدرين</h3>
                <button
                  onClick={() => setSelectedCompetition(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-3">
                {leaderboard.map((participant, index) => (
                  <div
                    key={participant._id}
                    className={`flex items-center justify-between p-4 rounded-xl ${
                      index === 0
                        ? "bg-gradient-to-l from-yellow-100 to-orange-100 border-2 border-yellow-400"
                        : index === 1
                        ? "bg-gradient-to-l from-gray-100 to-gray-200 border-2 border-gray-400"
                        : index === 2
                        ? "bg-gradient-to-l from-orange-100 to-red-100 border-2 border-orange-400"
                        : "bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-2xl font-bold text-gray-700">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{participant.userName}</p>
                        <p className="text-sm text-gray-600">
                          انضم في: {new Date(participant.joinedAt).toLocaleDateString("ar-SA")}
                        </p>
                      </div>
                    </div>
                    <div className="text-end">
                      <p className="text-2xl font-bold text-purple-600">{participant.score}</p>
                      <p className="text-xs text-gray-600">نقطة</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
