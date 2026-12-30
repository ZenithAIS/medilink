import "server-only";
import { createAppDbPublicClient } from "./app-db/server";

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  /** تاریخ انتشار ISO برای اسکیما (datePublished)؛ `date` نسخه‌ی نمایشی شمسی است. */
  publishedAt?: string;
  readingTime: string;
  /** URL عمومی تصویر شاخص؛ نبودنش یعنی کاور برداری دسته‌بندی نشان داده شود. */
  cover?: string;
  /** پاراگراف‌های متن مقاله. */
  body: string[];
};

type PostRow = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  content: string;
  cover_image: string | null;
  published_at: string | null;
};

const COLUMNS = "slug, title, excerpt, category, content, cover_image, published_at";

/** مقاله‌ها از پنل ادمین (جدول blog_posts در دیتابیس اپ) مدیریت می‌شوند؛ مقاله‌ای که published_at آن
 * در آینده است (زمان‌بندی‌شده) تا رسیدن زمانش نمایش داده نمی‌شود و با revalidate صفحه‌ها خودش ظاهر می‌شود. */
function toPost(row: PostRow): Post {
  const words = row.content.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    date: row.published_at ? new Date(row.published_at).toLocaleDateString("fa-IR") : "",
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : undefined,
    readingTime: `${minutes.toLocaleString("fa-IR")} دقیقه`,
    // کاورهای قدیمی با دامنه‌ی خود سایت ذخیره شده‌اند؛ next/image آدرس نسبی می‌خواهد.
    cover: row.cover_image?.replace(/^https?:\/\/(www\.)?medilinkapp\.online(?=\/)/, "") || undefined,
    body: row.content
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
  };
}

// خطای دیتابیس نباید بیلد یا کل صفحه‌ی بلاگ را از کار بیندازد؛ فقط لاگ می‌شود.
export async function getPublishedPosts(): Promise<Post[]> {
  try {
    const { data, error } = await createAppDbPublicClient()
      .from("blog_posts")
      .select(COLUMNS)
      .eq("published", true)
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
    if (error) throw error;
    return (data as PostRow[]).map(toPost);
  } catch (err) {
    console.error("[blog] reading posts failed:", err);
    return [];
  }
}

export type SitemapPost = { slug: string; lastModified: Date };

/**
 * فقط برای sitemap: برخلاف getPublishedPosts خطای دیتابیس را پرتاب می‌کند تا هرگز نقشه‌ای بدون پست ساخته نشود.
 * lastModified = جدیدترینِ published_at و updated_at (ردیف زمان‌بندی‌شده قبل از انتشار ساخته می‌شود، پس published_at بزرگ‌تر است).
 */
export async function getSitemapPosts(): Promise<SitemapPost[]> {
  const { data, error } = await createAppDbPublicClient()
    .from("blog_posts")
    .select("slug, published_at, updated_at")
    .eq("published", true)
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });
  if (error) throw new Error(`[sitemap] reading posts failed: ${error.message}`);
  if (!data) throw new Error("[sitemap] reading posts returned no data");
  return (data as { slug: string; published_at: string; updated_at: string | null }[]).map((row) => {
    const published = new Date(row.published_at).getTime();
    const updated = row.updated_at ? new Date(row.updated_at).getTime() : 0;
    return { slug: row.slug, lastModified: new Date(Math.max(published, updated)) };
  });
}

export async function getPost(slug: string): Promise<Post | null> {
  try {
    const { data, error } = await createAppDbPublicClient()
      .from("blog_posts")
      .select(COLUMNS)
      .eq("published", true)
      .lte("published_at", new Date().toISOString())
      .eq("slug", slug)
      .maybeSingle<PostRow>();
    if (error) throw error;
    return data ? toPost(data) : null;
  } catch (err) {
    console.error("[blog] reading post failed:", err);
    return null;
  }
}
