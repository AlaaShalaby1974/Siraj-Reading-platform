import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("books").order("desc").take(50);
  },
});

export const getByLevel = query({
  args: { readingLevel: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("books")
      .withIndex("by_reading_level", (q) => q.eq("readingLevel", args.readingLevel))
      .collect();
  },
});

export const getByCategory = query({
  args: { category: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("books")
      .withIndex("by_category", (q) => q.eq("category", args.category))
      .collect();
  },
});

export const getById = query({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.bookId);
  },
});

export const addBook = mutation({
  args: {
    title: v.string(),
    author: v.string(),
    description: v.string(),
    coverImage: v.string(),
    readingLevel: v.string(),
    ageGroup: v.string(),
    category: v.string(),
    pages: v.number(),
    publishedYear: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("books", args);
  },
});

export const updateBook = mutation({
  args: {
    bookId: v.id("books"),
    title: v.string(),
    author: v.string(),
    description: v.string(),
    coverImage: v.string(),
    readingLevel: v.string(),
    ageGroup: v.string(),
    category: v.string(),
    pages: v.number(),
    publishedYear: v.number(),
  },
  handler: async (ctx, args) => {
    const { bookId, ...updates } = args;
    await ctx.db.patch(bookId, updates);
    return bookId;
  },
});

export const deleteBook = mutation({
  args: { bookId: v.id("books") },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.bookId);
  },
});

export const generateUploadUrl = mutation({
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

// Seed sample books
export const seedSampleBooks = mutation({
  args: {},
  handler: async (ctx) => {
    const existingBooks = await ctx.db.query("books").take(1);
    if (existingBooks.length > 0) {
      return { message: "الكتب موجودة بالفعل" };
    }

    const sampleBooks = [
      {
        title: "الأرنب الذكي",
        author: "أحمد السعيد",
        description: "قصة مشوقة عن أرنب ذكي يتعلم دروساً قيمة في الحياة من خلال مغامراته اليومية في الغابة.",
        coverImage: "https://images.unsplash.com/photo-1585399000684-d2f72660f092?w=400&h=600&fit=crop",
        readingLevel: "روضة",
        ageGroup: "4-6",
        category: "قصص مصورة",
        pages: 20,
        publishedYear: 2023,
      },
      {
        title: "رحلة إلى الفضاء",
        author: "فاطمة محمد",
        description: "مغامرة علمية مثيرة تأخذ الأطفال في رحلة استكشافية إلى الفضاء الخارجي لاكتشاف الكواكب والنجوم.",
        coverImage: "https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-أول",
        ageGroup: "7-9",
        category: "علوم",
        pages: 35,
        publishedYear: 2023,
      },
      {
        title: "أسرار البحار",
        author: "خالد العمري",
        description: "اكتشف عالم البحار الساحر وتعرف على المخلوقات البحرية المدهشة في رحلة تعليمية ممتعة.",
        coverImage: "https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-ثاني",
        ageGroup: "7-9",
        category: "علوم",
        pages: 40,
        publishedYear: 2023,
      },
      {
        title: "حكايات جدتي",
        author: "نورة الحربي",
        description: "مجموعة من القصص التراثية الجميلة التي تحكيها الجدة لأحفادها، مليئة بالحكمة والعبر.",
        coverImage: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-ثالث",
        ageGroup: "10-12",
        category: "قصص مصورة",
        pages: 50,
        publishedYear: 2022,
      },
      {
        title: "المخترع الصغير",
        author: "سعد الدوسري",
        description: "قصة ملهمة عن طفل موهوب يحب الاختراع ويسعى لتحقيق أحلامه رغم التحديات.",
        coverImage: "https://images.unsplash.com/photo-1581092160562-40aa08e78837?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-رابع",
        ageGroup: "10-12",
        category: "كتب تعليمية",
        pages: 45,
        publishedYear: 2023,
      },
      {
        title: "عالم الديناصورات",
        author: "محمد الشمري",
        description: "رحلة عبر الزمن لاستكشاف عالم الديناصورات المثير وتعلم حقائق مذهلة عن هذه المخلوقات العملاقة.",
        coverImage: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-خامس",
        ageGroup: "10-12",
        category: "علوم",
        pages: 55,
        publishedYear: 2023,
      },
      {
        title: "قصص الأنبياء للأطفال",
        author: "عائشة القحطاني",
        description: "قصص الأنبياء مبسطة ومصورة بأسلوب جذاب يناسب الأطفال ويعلمهم القيم الإسلامية.",
        coverImage: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=600&fit=crop",
        readingLevel: "ابتدائي-سادس",
        ageGroup: "10-12",
        category: "تاريخ",
        pages: 80,
        publishedYear: 2022,
      },
      {
        title: "مغامرات سندباد",
        author: "علي الزهراني",
        description: "رواية مشوقة تحكي مغامرات سندباد البحري في رحلاته المثيرة عبر البحار والجزر الغامضة.",
        coverImage: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop",
        readingLevel: "متوسط-أول",
        ageGroup: "13-15",
        category: "روايات",
        pages: 120,
        publishedYear: 2023,
      },
      {
        title: "أساسيات البرمجة",
        author: "يوسف العتيبي",
        description: "كتاب تعليمي يقدم مفاهيم البرمجة بطريقة مبسطة وممتعة للمبتدئين من الشباب.",
        coverImage: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=400&h=600&fit=crop",
        readingLevel: "متوسط-ثاني",
        ageGroup: "13-15",
        category: "كتب تعليمية",
        pages: 150,
        publishedYear: 2023,
      },
      {
        title: "رحلة في التاريخ الإسلامي",
        author: "إبراهيم المطيري",
        description: "استكشاف شامل للتاريخ الإسلامي من البداية حتى العصر الحديث بأسلوب سلس وجذاب.",
        coverImage: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&h=600&fit=crop",
        readingLevel: "متوسط-ثالث",
        ageGroup: "13-15",
        category: "تاريخ",
        pages: 200,
        publishedYear: 2022,
      },
      {
        title: "الفيزياء الممتعة",
        author: "ريم الغامدي",
        description: "كتاب يشرح مفاهيم الفيزياء بطريقة ممتعة مع تجارب عملية يمكن تطبيقها في المنزل.",
        coverImage: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=600&fit=crop",
        readingLevel: "ثانوي",
        ageGroup: "16-18",
        category: "علوم",
        pages: 180,
        publishedYear: 2023,
      },
      {
        title: "ديوان الشعر العربي",
        author: "عبدالله الشهري",
        description: "مجموعة مختارة من أجمل قصائد الشعر العربي الكلاسيكي والحديث.",
        coverImage: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400&h=600&fit=crop",
        readingLevel: "ثانوي",
        ageGroup: "16-18",
        category: "شعر",
        pages: 250,
        publishedYear: 2022,
      },
    ];

    for (const book of sampleBooks) {
      await ctx.db.insert("books", book);
    }

    return { message: "تم إضافة الكتب التجريبية بنجاح", count: sampleBooks.length };
  },
});
