import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";

export const getActiveCompetitions = query({
  args: {},
  handler: async (ctx) => {
    const competitions = await ctx.db
      .query("competitions")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();

    const competitionsWithDetails = await Promise.all(
      competitions.map(async (comp) => {
        const participants = await ctx.db
          .query("competitionParticipants")
          .withIndex("by_competition", (q) => q.eq("competitionId", comp._id))
          .collect();

        return {
          ...comp,
          participantCount: participants.length,
        };
      })
    );

    return competitionsWithDetails;
  },
});

export const getCompetitionLeaderboard = query({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const participants = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", args.competitionId))
      .collect();

    const sorted = participants.sort((a, b) => b.score - a.score);

    return sorted.map((p, index) => ({
      ...p,
      rank: index + 1,
    }));
  },
});

export const getUserCompetitions = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const participations = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const competitions = await Promise.all(
      participations.map(async (p) => {
        const comp = await ctx.db.get(p.competitionId);
        return comp ? { ...comp, userScore: p.score, userRank: p.rank } : null;
      })
    );

    return competitions.filter((c) => c !== null);
  },
});

export const createCompetition = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    durationDays: v.number(),
    competitionType: v.string(),
    prize: v.string(),
    minParticipants: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول لإنشاء مسابقة");
    }

    const startDate = Date.now();
    const endDate = startDate + args.durationDays * 24 * 60 * 60 * 1000;

    return await ctx.db.insert("competitions", {
      title: args.title,
      description: args.description,
      startDate,
      endDate,
      competitionType: args.competitionType,
      prize: args.prize,
      isActive: true,
      minParticipants: args.minParticipants,
    });
  },
});

export const joinCompetition = mutation({
  args: { competitionId: v.id("competitions") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new ConvexError("يجب تسجيل الدخول للانضمام للمسابقة");
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("المستخدم غير موجود");
    }

    const competition = await ctx.db.get(args.competitionId);
    if (!competition) {
      throw new ConvexError("المسابقة غير موجودة");
    }

    if (!competition.isActive) {
      throw new ConvexError("المسابقة غير نشطة");
    }

    if (Date.now() > competition.endDate) {
      throw new ConvexError("المسابقة انتهت");
    }

    const existing = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", args.competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (existing) {
      throw new ConvexError("أنت بالفعل مشترك في هذه المسابقة");
    }

    await ctx.db.insert("competitionParticipants", {
      competitionId: args.competitionId,
      userId,
      userName: user.name || user.email || "متسابق",
      score: 0,
      rank: 0,
      joinedAt: Date.now(),
    });
  },
});

export const updateCompetitionScore = mutation({
  args: {
    competitionId: v.id("competitions"),
    scoreIncrement: v.number(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return;

    const participant = await ctx.db
      .query("competitionParticipants")
      .withIndex("by_competition", (q) => q.eq("competitionId", args.competitionId))
      .filter((q) => q.eq(q.field("userId"), userId))
      .first();

    if (!participant) return;

    await ctx.db.patch(participant._id, {
      score: participant.score + args.scoreIncrement,
    });
  },
});
