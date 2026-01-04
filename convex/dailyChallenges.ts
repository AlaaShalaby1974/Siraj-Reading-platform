import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getTodayChallenges = query({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().split("T")[0];
    
    const challenges = await ctx.db
      .query("dailyChallenges")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    if (challenges.length === 0) {
      return [];
    }

    const userId = await getAuthUserId(ctx);
    if (!userId) return challenges.map(c => ({ ...c, userProgress: null }));

    const userChallenges = await Promise.all(
      challenges.map(async (challenge) => {
        const userChallenge = await ctx.db
          .query("userDailyChallenges")
          .withIndex("by_user_and_challenge", (q) =>
            q.eq("userId", userId).eq("challengeId", challenge._id)
          )
          .first();

        return {
          ...challenge,
          userProgress: userChallenge,
        };
      })
    );

    return userChallenges;
  },
});

export const getUserChallengeProgress = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const today = new Date().toISOString().split("T")[0];
    
    const todayChallenges = await ctx.db
      .query("dailyChallenges")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    const progress = await Promise.all(
      todayChallenges.map(async (challenge) => {
        const userChallenge = await ctx.db
          .query("userDailyChallenges")
          .withIndex("by_user_and_challenge", (q) =>
            q.eq("userId", userId).eq("challengeId", challenge._id)
          )
          .first();

        return {
          challenge,
          progress: userChallenge,
        };
      })
    );

    return progress;
  },
});

export const createDailyChallenge = mutation({
  args: {
    challengeType: v.string(),
    targetValue: v.number(),
    reward: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split("T")[0];

    return await ctx.db.insert("dailyChallenges", {
      date: today,
      challengeType: args.challengeType,
      targetValue: args.targetValue,
      reward: args.reward,
      description: args.description,
    });
  },
});

export const updateChallengeProgress = mutation({
  args: {
    challengeId: v.id("dailyChallenges"),
    progressIncrement: v.number(),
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

    const existing = await ctx.db
      .query("userDailyChallenges")
      .withIndex("by_user_and_challenge", (q) =>
        q.eq("userId", userId).eq("challengeId", args.challengeId)
      )
      .first();

    if (existing) {
      const newValue = existing.currentValue + args.progressIncrement;
      const completed = newValue >= challenge.targetValue;

      await ctx.db.patch(existing._id, {
        currentValue: newValue,
        completed,
        completedAt: completed && !existing.completed ? Date.now() : existing.completedAt,
      });
    } else {
      const completed = args.progressIncrement >= challenge.targetValue;

      await ctx.db.insert("userDailyChallenges", {
        userId,
        challengeId: args.challengeId,
        currentValue: args.progressIncrement,
        completed,
        completedAt: completed ? Date.now() : undefined,
      });
    }
  },
});

export const initializeTodayChallenges = mutation({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().split("T")[0];
    
    const existing = await ctx.db
      .query("dailyChallenges")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();

    if (existing.length > 0) return;

    const challenges = [
      {
        challengeType: "read_pages",
        targetValue: 20,
        reward: "⭐ 50 نقطة",
        description: "اقرأ 20 صفحة اليوم",
      },
      {
        challengeType: "finish_book",
        targetValue: 1,
        reward: "🏆 100 نقطة",
        description: "أنهِ كتاباً واحداً",
      },
      {
        challengeType: "write_review",
        targetValue: 1,
        reward: "✍️ 30 نقطة",
        description: "اكتب تقييماً لكتاب",
      },
    ];

    for (const challenge of challenges) {
      await ctx.db.insert("dailyChallenges", {
        date: today,
        ...challenge,
      });
    }
  },
});
