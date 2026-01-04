import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import { toast } from "sonner";
import { Id } from "../../convex/_generated/dataModel";

export function ReadingRooms() {
  const rooms = useQuery(api.readingRooms.getActiveRooms);
  const books = useQuery(api.books.list);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Id<"readingRooms"> | null>(null);

  const createRoom = useMutation(api.readingRooms.createRoom);
  const joinRoom = useMutation(api.readingRooms.joinRoom);
  const leaveRoom = useMutation(api.readingRooms.leaveRoom);

  const [formData, setFormData] = useState({
    name: "",
    bookId: "" as Id<"books">,
    maxParticipants: 10,
    description: "",
  });

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRoom(formData);
      toast.success("تم إنشاء غرفة القراءة بنجاح! 🎉");
      setShowCreateForm(false);
      setFormData({
        name: "",
        bookId: "" as Id<"books">,
        maxParticipants: 10,
        description: "",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const handleJoinRoom = async (roomId: Id<"readingRooms">) => {
    try {
      await joinRoom({ roomId });
      toast.success("انضممت للغرفة بنجاح! 📖");
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const handleLeaveRoom = async (roomId: Id<"readingRooms">) => {
    try {
      await leaveRoom({ roomId });
      toast.success("غادرت الغرفة");
      setSelectedRoom(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "حدث خطأ";
      toast.error(message);
    }
  };

  const roomDetails = useQuery(
    api.readingRooms.getRoomDetails,
    selectedRoom ? { roomId: selectedRoom } : "skip"
  );

  if (rooms === undefined || books === undefined) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-pulse text-orange-600 text-lg">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">غرف القراءة الجماعية</h2>
          <p className="text-gray-600">اقرأ مع أصدقائك في نفس الوقت</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="px-6 py-3 bg-gradient-to-l from-orange-600 to-blue-600 text-white font-semibold rounded-xl hover:shadow-xl transition-all hover:scale-105"
        >
          {showCreateForm ? "إلغاء" : "+ إنشاء غرفة"}
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white rounded-2xl shadow-xl p-8 border border-orange-100">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">إنشاء غرفة قراءة جديدة</h3>
          <form onSubmit={handleCreateRoom} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                اسم الغرفة
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
                placeholder="مثال: نادي قراءة الأحد"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                اختر الكتاب
              </label>
              <select
                value={formData.bookId}
                onChange={(e) =>
                  setFormData({ ...formData, bookId: e.target.value as Id<"books"> })
                }
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
                required
              >
                <option value="">اختر كتاباً</option>
                {books.map((book) => (
                  <option key={book._id} value={book._id}>
                    {book.title} - {book.author}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الحد الأقصى للمشاركين
              </label>
              <input
                type="number"
                value={formData.maxParticipants}
                onChange={(e) =>
                  setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })
                }
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
                min="2"
                max="50"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                وصف الغرفة
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all"
                rows={3}
                placeholder="اكتب وصفاً مختصراً للغرفة..."
                required
              />
            </div>

            <button
              type="submit"
              className="w-full px-6 py-3 bg-gradient-to-l from-orange-600 to-blue-600 text-white font-semibold rounded-lg hover:shadow-xl transition-all hover:scale-105"
            >
              إنشاء الغرفة
            </button>
          </form>
        </div>
      )}

      {rooms.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl shadow-lg">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-orange-100 flex items-center justify-center">
            <span className="text-5xl">📚</span>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">لا توجد غرف قراءة حالياً</h3>
          <p className="text-gray-600 mb-6">كن أول من ينشئ غرفة قراءة جماعية!</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-6 py-3 bg-orange-600 text-white font-semibold rounded-lg hover:bg-orange-700 transition-colors"
          >
            إنشاء غرفة الآن
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <div
              key={room._id}
              className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all p-6 border border-orange-100 hover:-translate-y-1 cursor-pointer"
              onClick={() => setSelectedRoom(room._id)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-1">{room.name}</h3>
                  <p className="text-sm text-gray-600">المضيف: {room.hostName}</p>
                </div>
                <div className="flex items-center gap-1 px-3 py-1 bg-orange-100 rounded-full">
                  <span className="text-sm font-medium text-orange-700">
                    {room.participantCount}/{room.maxParticipants}
                  </span>
                  <span className="text-orange-600">👥</span>
                </div>
              </div>

              {room.book && (
                <div className="mb-4 p-3 bg-gradient-to-l from-orange-50 to-blue-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700 mb-1">📖 {room.book.title}</p>
                  <p className="text-xs text-gray-600">بقلم: {room.book.author}</p>
                </div>
              )}

              <p className="text-sm text-gray-600 mb-4 line-clamp-2">{room.description}</p>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="text-sm text-gray-600">
                  الصفحة الحالية: <span className="font-bold text-orange-600">{room.currentPage}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleJoinRoom(room._id);
                  }}
                  className="px-4 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 transition-colors"
                >
                  انضم
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedRoom && roomDetails && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{roomDetails.name}</h3>
                  <p className="text-gray-600">المضيف: {roomDetails.hostName}</p>
                </div>
                <button
                  onClick={() => setSelectedRoom(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              {roomDetails.book && (
                <div className="mb-6 p-4 bg-gradient-to-l from-orange-50 to-blue-50 rounded-xl">
                  <h4 className="font-bold text-gray-900 mb-2">📖 {roomDetails.book.title}</h4>
                  <p className="text-sm text-gray-600 mb-2">بقلم: {roomDetails.book.author}</p>
                  <p className="text-sm text-gray-700">{roomDetails.book.description}</p>
                </div>
              )}

              <div className="mb-6">
                <h4 className="font-bold text-gray-900 mb-3">المشاركون ({roomDetails.participants.length})</h4>
                <div className="space-y-2">
                  {roomDetails.participants.map((participant) => (
                    <div
                      key={participant._id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                          {participant.userName[0]}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{participant.userName}</p>
                          <p className="text-xs text-gray-600">
                            الصفحة: {participant.currentPage}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleLeaveRoom(selectedRoom)}
                className="w-full px-6 py-3 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
              >
                مغادرة الغرفة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
