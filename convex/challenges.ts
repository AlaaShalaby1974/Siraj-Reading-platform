import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getUserChallenges = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    return await ctx.db
      .query("readingChallenges")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();
  },
});

export const createChallenge = mutation({
  args: {
    challengeType: v.string(),
    targetValue: v.number(),
    durationDays: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لإنشاء تحدي");
    }

    const startDate = Date.now();
    const endDate = startDate + args.durationDays * 24 * 60 * 60 * 1000;

    let reward = "";
    if (args.challengeType === "monthly_books") {
      reward = `شارة قارئ ${args.targetValue} كتب 📚`;
    } else if (args.challengeType === "pages_goal") {
      reward = `شارة قارئ ${args.targetValue} صفحة 📖`;
    } else if (args.challengeType === "streak_challenge") {
      reward = `شارة المثابرة ${args.targetValue} يوم 🔥`;
    }

    return await ctx.db.insert("readingChallenges", {
      userId,
      challengeType: args.challengeType,
      targetValue: args.targetValue,
      currentValue: 0,
      startDate,
      endDate,
      completed: false,
      reward,
    });
  },
});

export const updateChallengeProgress = mutation({
  args: {
    challengeId: v.id("readingChallenges"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول");
    }

    const challenge = await ctx.db.get(args.challengeId);
    if (!challenge) {
      throw new ConvexError("التحدي غير موجود");
    }

    if (challenge.userId !== userId) {
      throw new ConvexError("هذا ليس تحديك");
    }

    // Get current stats
    const stats = await ctx.db
      .query("readingStats")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();

    if (!stats) return;

    let currentValue = 0;

    if (challenge.challengeType === "monthly_books") {
      currentValue = stats.totalBooksRead;
    } else if (challenge.challengeType === "pages_goal") {
      currentValue = stats.totalPagesRead;
    } else if (challenge.challengeType === "streak_challenge") {
      currentValue = stats.currentStreak;
    }

    const completed = currentValue >= challenge.targetValue;

    await ctx.db.patch(args.challengeId, {
      currentValue,
      completed,
    });

    return { completed, currentValue };
  },
});
