import Link from "next/link";
import PageHero from "@/app/components/PageHero";
import Figure from "@/app/components/Figure";
import BlogCover from "@/app/components/BlogCover";
import NewsletterCta from "@/app/components/NewsletterCta";
import Reveal from "@/app/components/Reveal";
import type { Post } from "@/app/lib/blog";
import { blogPageHref, pageSlice } from "@/app/lib/blog-pages";

/** یک صفحه از فهرست مقاله‌ها؛ /blog و /blog/page/[page] هر دو همین را نشان می‌دهند. */
export default function BlogList({ posts, page }: { posts: Post[]; page: number }) {
  const categories = Array.from(new Set(posts.map((p) => p.category)));
  const { items, pageCount } = pageSlice(posts, page);
  const [featured, ...rest] = items;

  return (
    <main>
      <PageHero
        badge="بلاگ و منابع"
        title="آنچه درباره‌ی"
        highlight="کلینیک هوشمند می‌دانیم"
        description="تجربه‌ها و راهنماهای عملی برای مدیران کلینیک و کادر درمان."
      />

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ul className="flex flex-wrap gap-2 justify-center mb-12">
            {categories.map((category) => (
              <li
                key={category}
                className="px-4 py-2 rounded-full bg-cream-100 border border-cream-300 text-sm text-ink-700"
              >
                {category}
              </li>
            ))}
          </ul>

          {!featured && (
            <p className="text-center text-ink-400 py-16">
              به‌زودی اولین مقاله‌ها منتشر می‌شوند.
            </p>
          )}

          {/* مقاله‌ی شاخص */}
          {featured && (
          <Reveal className="mb-12">
          <Link
            href={`/blog/${featured.slug}`}
            className="group grid grid-cols-1 lg:grid-cols-2 gap-8 items-center rounded-2xl border border-cream-300 overflow-hidden hover:shadow-lg transition-shadow"
          >
            {featured.cover ? (
              <Figure
                src={featured.cover}
                alt={`تصویر شاخص ${featured.title}`}
                placeholder=""
                className="aspect-[16/10]"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <BlogCover
                category={featured.category}
                className="aspect-[16/10] w-full"
              />
            )}
            <div className="p-6 lg:pe-10">
              <div className="flex items-center gap-3 text-xs text-ink-400 mb-3">
                <span className="text-brand-600 font-medium">
                  {featured.category}
                </span>
                <span>{featured.date}</span>
                <span>{featured.readingTime}</span>
              </div>
              <h2 className="text-3xl font-black text-ink-900 mb-3 group-hover:text-brand-600 transition-colors">
                {featured.title}
              </h2>
              <p className="text-ink-400 text-sm leading-relaxed mb-4">
                {featured.excerpt}
              </p>
              <span className="text-brand-600 font-bold text-sm group-hover:underline">
                مطالعه‌ی مقاله
              </span>
            </div>
          </Link>
          </Reveal>
          )}

          {/* شبکه‌ی مقالات */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {rest.map((post, i) => (
              <Reveal key={post.slug} delay={i * 80}>
              <Link
                href={`/blog/${post.slug}`}
                className="group rounded-2xl border border-cream-300 overflow-hidden hover:shadow-md transition-shadow flex flex-col"
              >
                {post.cover ? (
                  <Figure
                    src={post.cover}
                    alt={`تصویر شاخص ${post.title}`}
                    placeholder=""
                    className="aspect-[16/10]"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                ) : (
                  <BlogCover
                    category={post.category}
                    className="aspect-[16/10] w-full"
                  />
                )}
                <div className="p-5 flex flex-col grow">
                  <div className="flex items-center gap-3 text-xs text-ink-400 mb-2">
                    <span className="text-brand-600 font-medium">
                      {post.category}
                    </span>
                    <span>{post.readingTime}</span>
                  </div>
                  <h3 className="text-base font-bold text-ink-900 mb-2 group-hover:text-brand-600 transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-ink-400 text-sm leading-relaxed grow">
                    {post.excerpt}
                  </p>
                  <span className="text-xs text-ink-400 mt-4">
                    {post.date}
                  </span>
                </div>
              </Link>
              </Reveal>
            ))}
          </div>

          {pageCount > 1 && (
            <nav aria-label="صفحه‌های بلاگ" className="mt-12 flex flex-wrap justify-center gap-2">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={blogPageHref(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={`flex h-11 min-w-11 items-center justify-center rounded-xl border px-3 text-sm font-bold ${
                    n === page ? "border-brand-400 bg-brand-400 text-white" : "border-cream-300 text-ink-700 hover:border-brand-300"
                  }`}
                >
                  {n.toLocaleString("fa-IR")}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </section>

      <NewsletterCta />
    </main>
  );
}
