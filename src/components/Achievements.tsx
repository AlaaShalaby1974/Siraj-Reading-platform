import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";

export function Achievements() {
  const achievements = useQuery(api.readingProgress.getUserAchievements);
  const [showAll, setShowAll] = useState(false);

  if (!achievements || achievements.length === 0) {
    return null;
  }

  const displayedAchievements = showAll ? achievements : achievements.slice(0, 3);

  return (
    <div className="mb-12">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-900">إنجازاتك 🏆</h2>
        {achievements.length > 3 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-orange-600 hover:text-orange-700 font-medium text-sm transition-colors"
          >
            {showAll ? "عرض أقل" : `عرض الكل (${achievements.length})`}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedAchievements.map((achievement) => (
          <div
            key={achievement._id}
            className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-2xl p-6 border-2 border-yellow-200 shadow-lg hover:shadow-xl hover:scale-105 transition-all"
          >
            <div className="flex items-start gap-4">
              <div className="text-5xl">{achievement.icon}</div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-1">
                  {achievement.title}
                </h3>
                <p className="text-gray-600 text-sm mb-3">
                  {achievement.description}
                </p>
                <p className="text-xs text-gray-500">
                  تم الإنجاز: {new Date(achievement.unlockedAt).toLocaleDateString('ar-SA')}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {achievements.length === 0 && (
        <div className="text-center py-12 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl">
          <div className="text-6xl mb-4">🎯</div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">ابدأ رحلتك!</h3>
          <p className="text-gray-600">
            اقرأ كتبك الأولى لتحصل على إنجازات رائعة
          </p>
        </div>
      )}
    </div>
  );
}
