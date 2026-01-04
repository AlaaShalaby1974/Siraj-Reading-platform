import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getActiveRooms = query({
  args: {},
  handler: async (ctx) => {
    const rooms = await ctx.db
      .query("readingRooms")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    const roomsWithDetails = await Promise.all(
      rooms.map(async (room) => {
        const book = await ctx.db.get(room.bookId);
        const participants = await ctx.db
          .query("roomParticipants")
          .withIndex("by_room", (q) => q.eq("roomId", room._id))
          .collect();

        return {
          ...room,
          book,
          participantCount: participants.length,
          hostName: room.hostName,
        };
      })
    );

    return roomsWithDetails;
  },
});

export const getRoomDetails = query({
  args: { roomId: v.id("readingRooms") },
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) return null;

    const book = await ctx.db.get(room.bookId);
    const participants = await ctx.db
      .query("roomParticipants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    return {
      ...room,
      book,
      participants,
      hostName: room.hostName,
    };
  },
});

export const createRoom = mutation({
  args: {
    name: v.string(),
    bookId: v.id("books"),
    maxParticipants: v.number(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لإنشاء غرفة قراءة");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("المستخدم غير موجود");
    }

    const book = await ctx.db.get(args.bookId);
    if (!book) {
      throw new ConvexError("الكتاب غير موجود");
    }

    const roomId = await ctx.db.insert("readingRooms", {
      name: args.name,
      bookId: args.bookId,
      hostId: userId,
      hostName: user.name || user.email || "مضيف",
      currentPage: 1,
      isActive: true,
      maxParticipants: args.maxParticipants,
      description: args.description,
    });

    await ctx.db.insert("roomParticipants", {
      roomId,
      userId,
      userName: user.name || user.email || "قارئ",
      currentPage: 1,
      joinedAt: Date.now(),
      lastActiveAt: Date.now(),
    });

    return roomId;
  },
});

export const joinRoom = mutation({
  args: { roomId: v.id("readingRooms") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول للانضمام للغرفة");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("المستخدم غير موجود");
    }

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new ConvexError("الغرفة غير موجودة");
    }

    if (!room.isActive) {
      throw new ConvexError("الغرفة غير نشطة");
    }

    const existing = await ctx.db
      .query("roomParticipants")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", args.roomId).eq("userId", userId)
      )
      .first();

    if (existing) {
      throw new ConvexError("أنت بالفعل في هذه الغرفة");
    }

    const participants = await ctx.db
      .query("roomParticipants")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    if (participants.length >= room.maxParticipants) {
      throw new ConvexError("الغرفة ممتلئة");
    }

    await ctx.db.insert("roomParticipants", {
      roomId: args.roomId,
      userId,
      userName: user.name || user.email || "قارئ",
      currentPage: room.currentPage,
      joinedAt: Date.now(),
      lastActiveAt: Date.now(),
    });
  },
});

export const updateRoomPage = mutation({
  args: {
    roomId: v.id("readingRooms"),
    page: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول");
    }

    const room = await ctx.db.get(args.roomId);
    if (!room) {
      throw new ConvexError("الغرفة غير موجودة");
    }

    if (room.hostId !== userId) {
      throw new ConvexError("فقط المضيف يمكنه تحديث الصفحة");
    }

    await ctx.db.patch(args.roomId, {
      currentPage: args.page,
    });
  },
});

export const leaveRoom = mutation({
  args: { roomId: v.id("readingRooms") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول");
    }

    const participant = await ctx.db
      .query("roomParticipants")
      .withIndex("by_room_and_user", (q) =>
        q.eq("roomId", args.roomId).eq("userId", userId)
      )
      .first();

    if (!participant) {
      throw new ConvexError("أنت لست في هذه الغرفة");
    }

    await ctx.db.delete(participant._id);

    const room = await ctx.db.get(args.roomId);
    if (room && room.hostId === userId) {
      await ctx.db.patch(args.roomId, { isActive: false });
    }
  },
});
