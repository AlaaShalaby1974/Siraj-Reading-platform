import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getUserProgress = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }
    
    return await ctx.db
      .query("readingProgress")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
  },
});

export const getBookProgress = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }
    
    const progress = await ctx.db
      .query("readingProgress")
      .withIndex("by_user_and_book", (q) => 
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();
    
    return progress;
  },
});

export const updateProgress = mutation({
  args: {
    bookId: v.id("books"),
    currentPage: v.number(),
    totalPages: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لحفظ التقدم");
    }

    const existing = await ctx.db
      .query("readingProgress")
      .withIndex("by_user_and_book", (q) => 
        q.eq("userId", userId).eq("bookId", args.bookId)
      )
      .first();

    const completed = args.currentPage >= args.totalPages;

    if (existing) {
      await ctx.db.patch(existing._id, {
        currentPage: args.currentPage,
        totalPages: args.totalPages,
        completed,
        lastReadAt: Date.now(),
      });
    } else {
      await ctx.db.insert("readingProgress", {
        userId,
        bookId: args.bookId,
        currentPage: args.currentPage,
        totalPages: args.totalPages,
        completed,
        lastReadAt: Date.now(),
      });
    }

    // Update reading stats
    await updateReadingStats(ctx, userId);

    // Check for achievements
    if (completed) {
      await checkAchievements(ctx, userId);
    }

    return null;
  },
});

async function updateReadingStats(ctx: any, userId: any) {
  const stats = await ctx.db
    .query("readingStats")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .first();

  const allProgress = await ctx.db
    .query("readingProgress")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .collect();

  const totalBooksRead = allProgress.filter((p: any) => p.completed).length;
  const totalPagesRead = allProgress.reduce((sum: number, p: any) => sum + p.currentPage, 0);

  const today = new Date().setHours(0, 0, 0, 0);
  const lastRead = stats?.lastReadDate || 0;
  const lastReadDay = new Date(lastRead).setHours(0, 0, 0, 0);
  
  let currentStreak = stats?.currentStreak || 0;
  const daysDiff = Math.floor((today - lastReadDay) / (1000 * 60 * 60 * 24));

  if (daysDiff === 0) {
    // Same day, keep streak
  } else if (daysDiff === 1) {
    // Next day, increment streak
    currentStreak += 1;
  } else {
    // Streak broken, reset to 1
    currentStreak = 1;
  }

  const longestStreak = Math.max(stats?.longestStreak || 0, currentStreak);

  if (stats) {
    await ctx.db.patch(stats._id, {
      totalBooksRead,
      totalPagesRead,
      currentStreak,
      longestStreak,
      lastReadDate: Date.now(),
    });
  } else {
    await ctx.db.insert("readingStats", {
      userId,
      totalBooksRead,
      totalPagesRead,
      currentStreak: 1,
      longestStreak: 1,
      lastReadDate: Date.now(),
    });
  }
}

async function checkAchievements(ctx: any, userId: any) {
  const stats = await ctx.db
    .query("readingStats")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .first();

  if (!stats) return;

  const existingAchievements = await ctx.db
    .query("achievements")
    .withIndex("by_user", (q: any) => q.eq("userId", userId))
    .collect();

  const achievementTypes = existingAchievements.map((a: any) => a.achievementType);

  const newAchievements = [];

  // First book
  if (stats.totalBooksRead >= 1 && !achievementTypes.includes("first_book")) {
    newAchievements.push({
      achievementType: "first_book",
      title: "القارئ المبتدئ",
      description: "أكملت قراءة أول كتاب!",
      icon: "📖",
    });
  }

  // 5 books
  if (stats.totalBooksRead >= 5 && !achievementTypes.includes("5_books")) {
    newAchievements.push({
      achievementType: "5_books",
      title: "القارئ النشط",
      description: "أكملت قراءة 5 كتب!",
      icon: "📚",
    });
  }

  // 10 books
  if (stats.totalBooksRead >= 10 && !achievementTypes.includes("10_books")) {
    newAchievements.push({
      achievementType: "10_books",
      title: "عاشق الكتب",
      description: "أكملت قراءة 10 كتب!",
      icon: "🎓",
    });
  }

  // 100 pages
  if (stats.totalPagesRead >= 100 && !achievementTypes.includes("100_pages")) {
    newAchievements.push({
      achievementType: "100_pages",
      title: "قارئ مثابر",
      description: "قرأت 100 صفحة!",
      icon: "⭐",
    });
  }

  // 500 pages
  if (stats.totalPagesRead >= 500 && !achievementTypes.includes("500_pages")) {
    newAchievements.push({
      achievementType: "500_pages",
      title: "القارئ المتميز",
      description: "قرأت 500 صفحة!",
      icon: "🌟",
    });
  }

  // 7 day streak
  if (stats.currentStreak >= 7 && !achievementTypes.includes("7_day_streak")) {
    newAchievements.push({
      achievementType: "7_day_streak",
      title: "المثابر الأسبوعي",
      description: "قرأت لمدة 7 أيام متتالية!",
      icon: "🔥",
    });
  }

  // 30 day streak
  if (stats.currentStreak >= 30 && !achievementTypes.includes("30_day_streak")) {
    newAchievements.push({
      achievementType: "30_day_streak",
      title: "المثابر الشهري",
      description: "قرأت لمدة 30 يوماً متتالية!",
      icon: "💎",
    });
  }

  // Insert new achievements
  for (const achievement of newAchievements) {
    await ctx.db.insert("achievements", {
      userId,
      ...achievement,
      unlockedAt: Date.now(),
    });
  }
}

export const getUserStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const stats = await ctx.db
      .query("readingStats")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    return stats;
  },
});

export const getUserAchievements = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    return await ctx.db
      .query("achievements")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});
