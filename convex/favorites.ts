import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getUserFavorites = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const favorites = await ctx.db
      .query("favorites")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const books = await Promise.all(
      favorites.map(async (fav) => {
        const book = await ctx.db.get(fav.bookId);
        return book;
      })
    );

    return books.filter((book) => book !== null);
  },
});

export const isFavorite = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const favorite = await ctx.db
      .query("favorites")
      .withIndex("by_user_and_book", (q) =>
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();

    return favorite !== null;
  },
});

export const toggleFavorite = mutation({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لإضافة كتاب للمفضلة");
    }

    const existing = await ctx.db
      .query("favorites")
      .withIndex("by_user_and_book", (q) =>
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      return { added: false };
    } else {
      await ctx.db.insert("favorites", {
        userId,
        bookId: args.bookId,
      });
      return { added: true };
    }
  },
});
