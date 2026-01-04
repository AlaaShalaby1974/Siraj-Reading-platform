import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useEffect } from "react";

export function DailyChallenges() {
  const challenges = useQuery(api.dailyChallenges.getTodayChallenges);
  const initializeChallenges = useMutation(api.dailyChallenges.initializeTodayChallenges);

  useEffect(() => {
    if (challenges !== undefined && challenges.length === 0) {
      initializeChallenges();
    }
  }, [challenges]);

  if (challenges === undefined) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-orange-600 text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">تحديات اليوم 🎯</h2>
        <p className="text-gray-600">أكمل التحديات اليومية واكسب النقاط!</p>
      </div>

      {challenges.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-orange-100 flex items-center justify-center">
            <span className="text-5xl">🎯</span>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">لا توجد تحديات اليوم</h3>
          <p className="text-gray-600">تحقق مرة أخرى غداً!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {challenges.map((challenge) => {
            const progress = challenge.userProgress?.currentValue || 0;
            const percentage = Math.min((progress / challenge.targetValue) * 100, 100);
            const isCompleted = challenge.userProgress?.completed || false;

            return (
              <div
                key={challenge._id}
                className={`bg-white rounded-2xl shadow-lg p-6 border-2 transition-all hover:shadow-xl ${
                  isCompleted
                    ? "border-green-500 bg-gradient-to-br from-green-50 to-white"
                    : "border-orange-200 hover:border-orange-400"
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-2">
                      {challenge.description}
                    </h3>
                    <p className="text-sm text-gray-600">المكافأة: {challenge.reward}</p>
                  </div>
                  {isCompleted && (
                    <div className="text-3xl">✅</div>
                  )}
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>التقدم</span>
                    <span className="font-bold">
                      {progress} / {challenge.targetValue}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isCompleted
                          ? "bg-gradient-to-r from-green-500 to-emerald-500"
                          : "bg-gradient-to-r from-orange-500 to-blue-500"
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                {isCompleted && (
                  <div className="text-center py-2 bg-green-100 rounded-lg">
                    <p className="text-sm font-semibold text-green-700">
                      🎉 تم إكمال التحدي!
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-gradient-to-l from-orange-50 to-blue-50 rounded-2xl p-8 text-center">
        <h3 className="text-2xl font-bold text-gray-900 mb-3">💡 نصيحة اليوم</h3>
        <p className="text-gray-700 text-lg">
          القراءة اليومية تحسن التركيز والذاكرة. خصص 20 دقيقة يومياً للقراءة!
        </p>
      </div>
    </div>
  );
}
