import { query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getRecommendations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      // Return popular books for non-logged in users
      return await getPopularBooks(ctx);
    }

    // Get user's reading history
    const progress = await ctx.db
      .query("readingProgress")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    if (progress.length === 0) {
      return await getPopularBooks(ctx);
    }

    // Get books user has read
    const readBooks = await Promise.all(
      progress.map((p) => ctx.db.get(p.bookId))
    );

    const validBooks = readBooks.filter((book) => book !== null);

    if (validBooks.length === 0) {
      return await getPopularBooks(ctx);
    }

    // Find most common category and level
    const categories = validBooks.map((book) => book!.category);
    const levels = validBooks.map((book) => book!.readingLevel);

    const mostCommonCategory = getMostCommon(categories);
    const mostCommonLevel = getMostCommon(levels);

    // Get books in same category/level that user hasn't read
    const readBookIds = new Set(progress.map((p) => p.bookId));
    
    let recommendations = await ctx.db
      .query("books")
      .withIndex("by_category", (q) => q.eq("category", mostCommonCategory))
      .collect();

    recommendations = recommendations.filter(
      (book) => !readBookIds.has(book._id)
    );

    // If not enough, add books from same level
    if (recommendations.length < 6) {
      const levelBooks = await ctx.db
        .query("books")
        .withIndex("by_reading_level", (q) => q.eq("readingLevel", mostCommonLevel))
        .collect();

      const filtered = levelBooks.filter(
        (book) => !readBookIds.has(book._id) && !recommendations.find(r => r._id === book._id)
      );

      recommendations = [...recommendations, ...filtered];
    }

    return recommendations.slice(0, 8);
  },
});

async function getPopularBooks(ctx: any) {
  const allBooks = await ctx.db.query("books").take(20);
  
  const booksWithReviews = await Promise.all(
    allBooks.map(async (book: any) => {
      const reviews = await ctx.db
        .query("reviews")
        .withIndex("by_book", (q: any) => q.eq("bookId", book._id))
        .collect();

      const rating = reviews.length > 0
        ? reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / reviews.length
        : 0;

      return { ...book, reviewCount: reviews.length, rating };
    })
  );

  return booksWithReviews
    .sort((a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating)
    .slice(0, 8);
}

function getMostCommon(arr: string[]): string {
  const counts: Record<string, number> = {};
  arr.forEach((item) => {
    counts[item] = (counts[item] || 0) + 1;
  });

  let maxCount = 0;
  let mostCommon = arr[0];

  for (const [item, count] of Object.entries(counts)) {
    if (count > maxCount) {
      maxCount = count;
      mostCommon = item;
    }
  }

  return mostCommon;
}
