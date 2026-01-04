import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getBookReviews = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("reviews")
      .withIndex("by_book", (q) => q.eq("bookId", args.bookId))
      .order("desc")
      .collect();
  },
});

export const getUserReview = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    return await ctx.db
      .query("reviews")
      .withIndex("by_user_and_book", (q) =>
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();
  },
});

export const getBookRating = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_book", (q) => q.eq("bookId", args.bookId))
      .collect();

    if (reviews.length === 0) {
      return { average: 0, count: 0 };
    }

    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    const average = sum / reviews.length;

    return {
      average: Math.round(average * 10) / 10,
      count: reviews.length,
    };
  },
});

export const addReview = mutation({
  args: {
    bookId: v.id("books"),
    rating: v.number(),
    comment: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لإضافة تقييم");
    }

    if (args.rating < 1 || args.rating > 5) {
      throw new ConvexError("التقييم يجب أن يكون بين 1 و 5");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("المستخدم غير موجود");
    }

    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_user_and_book", (q) =>
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        rating: args.rating,
        comment: args.comment,
      });
      return existing._id;
    }

    return await ctx.db.insert("reviews", {
      userId,
      bookId: args.bookId,
      rating: args.rating,
      comment: args.comment,
      userName: user.name || user.email || "قارئ",
    });
  },
});

export const deleteReview = mutation({
  args: { reviewId: v.id("reviews") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لحذف التقييم");
    }

    const review = await ctx.db.get(args.reviewId);
    if (!review) {
      throw new ConvexError("التقييم غير موجود");
    }

    if (review.userId !== userId) {
      throw new ConvexError("لا يمكنك حذف تقييم شخص آخر");
    }

    await ctx.db.delete(args.reviewId);
  },
});
