import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";

const applicationTables = {
  books: defineTable({
    title: v.string(),
    author: v.string(),
    description: v.string(),
    coverImage: v.string(),
    readingLevel: v.string(),
    ageGroup: v.string(),
    category: v.string(),
    pages: v.number(),
    publishedYear: v.number(),
  })
    .index("by_reading_level", ["readingLevel"])
    .index("by_age_group", ["ageGroup"])
    .index("by_category", ["category"]),

  readingProgress: defineTable({
    userId: v.id("users"),
    bookId: v.id("books"),
    currentPage: v.number(),
    totalPages: v.number(),
    completed: v.boolean(),
    lastReadAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_book", ["userId", "bookId"]),

  readingStats: defineTable({
    userId: v.id("users"),
    totalBooksRead: v.number(),
    totalPagesRead: v.number(),
    currentStreak: v.number(),
    longestStreak: v.number(),
    lastReadDate: v.number(),
  }).index("by_user", ["userId"]),

  achievements: defineTable({
    userId: v.id("users"),
    achievementType: v.string(),
    title: v.string(),
    description: v.string(),
    icon: v.string(),
    unlockedAt: v.number(),
  }).index("by_user", ["userId"]),

  reviews: defineTable({
    userId: v.id("users"),
    bookId: v.id("books"),
    rating: v.number(),
    comment: v.string(),
    userName: v.string(),
  })
    .index("by_book", ["bookId"])
    .index("by_user", ["userId"])
    .index("by_user_and_book", ["userId", "bookId"]),

  favorites: defineTable({
    userId: v.id("users"),
    bookId: v.id("books"),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_book", ["userId", "bookId"]),

  readingChallenges: defineTable({
    userId: v.id("users"),
    challengeType: v.string(),
    targetValue: v.number(),
    currentValue: v.number(),
    startDate: v.number(),
    endDate: v.number(),
    completed: v.boolean(),
    reward: v.string(),
  }).index("by_user", ["userId"]),

  readingRooms: defineTable({
    name: v.string(),
    bookId: v.id("books"),
    hostId: v.id("users"),
    hostName: v.string(),
    currentPage: v.number(),
    isActive: v.boolean(),
    maxParticipants: v.number(),
    description: v.string(),
  })
    .index("by_book", ["bookId"])
    .index("by_host", ["hostId"])
    .index("by_active", ["isActive"]),

  roomParticipants: defineTable({
    roomId: v.id("readingRooms"),
    userId: v.id("users"),
    userName: v.string(),
    currentPage: v.number(),
    joinedAt: v.number(),
    lastActiveAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"])
    .index("by_room_and_user", ["roomId", "userId"]),

  competitions: defineTable({
    title: v.string(),
    description: v.string(),
    startDate: v.number(),
    endDate: v.number(),
    competitionType: v.string(),
    prize: v.string(),
    isActive: v.boolean(),
    minParticipants: v.number(),
  }).index("by_active", ["isActive"]),

  competitionParticipants: defineTable({
    competitionId: v.id("competitions"),
    userId: v.id("users"),
    userName: v.string(),
    score: v.number(),
    rank: v.number(),
    joinedAt: v.number(),
  })
    .index("by_competition", ["competitionId"])
    .index("by_user", ["userId"])
    .index("by_competition_and_score", ["competitionId", "score"]),

  dailyChallenges: defineTable({
    date: v.string(),
    challengeType: v.string(),
    targetValue: v.number(),
    reward: v.string(),
    description: v.string(),
  }).index("by_date", ["date"]),

  userDailyChallenges: defineTable({
    userId: v.id("users"),
    challengeId: v.id("dailyChallenges"),
    currentValue: v.number(),
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_challenge", ["challengeId"])
    .index("by_user_and_challenge", ["userId", "challengeId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
