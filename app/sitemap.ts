import type { MetadataRoute } from "next";
import { siteUrl } from "./lib/site";
import { products } from "./lib/products";
import { services } from "./lib/services";
import { getSitemapPosts } from "./lib/blog";

// روی هر درخواست ساخته می‌شود. با `revalidate` این route روی Vercel مثل فایل استاتیکِ بیلد سرو می‌شد و فقط با دیپلوی عوض
// می‌شد؛ پست‌های زمان‌بندی‌شده (published_at در آینده) هم هیچ رویدادی برای تازه‌سازی ندارند. هزینه: یک کوئریِ سبک در هر درخواست.
// خطای دیتابیس پرتاب می‌شود (پاسخ 5xx) تا هیچ‌وقت نقشه‌ای بدون پست سرو نشود؛ گوگل در خطای موقت نسخه‌ی قبلی را نگه می‌دارد.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getSitemapPosts();
  const newestPost = posts.reduce<Date | undefined>(
    (max, p) => (!max || p.lastModified > max ? p.lastModified : max),
    undefined,
  );

  // صفحات استاتیک lastModified ندارند: تاریخِ ساختگی (مثل زمانِ درخواست) بدتر از نبودنش است.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/products`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/services`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/pricing`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/calculator`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteUrl}/clients`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/about`, changeFrequency: "yearly", priority: 0.6 },
    { url: `${siteUrl}/faq`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/blog`, lastModified: newestPost, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  return [
    ...staticRoutes,
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...services.map((service) => ({
      url: `${siteUrl}/services/${service.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...posts.map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: post.lastModified,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
