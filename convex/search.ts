import { query } from "./_generated/server";
import { v } from "convex/values";

export const searchBooks = query({
  args: {
    searchTerm: v.string(),
    level: v.optional(v.string()),
    category: v.optional(v.string()),
    minRating: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    let books = await ctx.db.query("books").collect();

    // Filter by search term
    if (args.searchTerm) {
      const term = args.searchTerm.toLowerCase();
      books = books.filter(
        (book) =>
          book.title.toLowerCase().includes(term) ||
          book.author.toLowerCase().includes(term) ||
          book.description.toLowerCase().includes(term)
      );
    }

    // Filter by level
    if (args.level && args.level !== "الكل") {
      books = books.filter((book) => book.readingLevel === args.level);
    }

    // Filter by category
    if (args.category && args.category !== "الكل") {
      books = books.filter((book) => book.category === args.category);
    }

    // Filter by rating if specified
    if (args.minRating) {
      const booksWithRatings = await Promise.all(
        books.map(async (book) => {
          const reviews = await ctx.db
            .query("reviews")
            .withIndex("by_book", (q) => q.eq("bookId", book._id))
            .collect();

          if (reviews.length === 0) return null;

          const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
          const average = sum / reviews.length;

          return average >= args.minRating! ? book : null;
        })
      );

      books = booksWithRatings.filter((book) => book !== null) as any[];
    }

    return books;
  },
});
