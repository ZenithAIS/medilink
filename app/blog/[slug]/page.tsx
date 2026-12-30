import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import NewsletterCta from "@/app/components/NewsletterCta";
import Figure from "@/app/components/Figure";
import BlogCover from "@/app/components/BlogCover";
import NoShowCalculator from "@/app/components/NoShowCalculator";
import Reveal from "@/app/components/Reveal";
import { getPublishedPosts, getPost } from "@/app/lib/blog";
import { jsonLdScriptProps } from "@/app/lib/json-ld";
import { articleSchema, classifyHref, parseMedia, parseTable, safeImageSrc } from "@/app/lib/blog-markup";
import { ctaForPost } from "@/app/lib/blog-cta";
import { trialUrl } from "@/app/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

// مقاله‌های جدیدِ منتشرشده بعد از بیلد، در اولین درخواست ساخته می‌شوند (dynamicParams پیش‌فرض).
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};

  return {
    title: `${post.title} | بلاگ مدیلینک`,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      url: `/blog/${post.slug}`,
      ...(post.cover ? { images: [{ url: post.cover, width: 1200, height: 675, alt: post.title }] } : {}),
    },
    twitter: {
      card: post.cover ? "summary_large_image" : "summary",
      ...(post.cover ? { images: [post.cover] } : {}),
    },
  };
}

// لینک «[متن](آدرس)» و پررنگ «**متن**» داخل پاراگراف و آیتم لیست؛ لینک‌های داخلی سایت با Link باز می‌شوند.
function inline(text: string) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const target = classifyHref(href);
      // لینکِ ناامن (javascript:، data:، //host، http: ...) هرگز href نمی‌شود؛ فقط برچسبِ متن می‌ماند.
      if (!target) return label;
      const cls = "text-brand-600 underline underline-offset-4 hover:text-brand-700";
      return target.local ? (
        <Link key={i} href={target.href} className={cls}>
          {label}
        </Link>
      ) : (
        <a key={i} href={target.href} className={cls} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

// هر بلوک متن (جداشده با خط خالی) می‌تواند تیتر «## »/«### »، لیست «- »، تصویر «![alt](url)»، جدول «| … |» یا پاراگراف باشد.
function renderBlock(block: string, key: number) {
  // نشانه‌های جامانده‌ی ویرایش مثل <!--IMG2--> نباید به خواننده نشان داده شوند.
  if (/^(<|&lt;)!--[\s\S]*--(>|&gt;)$/.test(block.trim())) return null;
  if (block.startsWith("### ")) {
    return (
      <h3 key={key} className="text-xl font-bold text-ink-900 pt-2">
        {block.slice(4)}
      </h3>
    );
  }
  if (block.startsWith("## ")) {
    return (
      <h2 key={key} className="text-2xl font-black text-ink-900 pt-6">
        {block.slice(3)}
      </h2>
    );
  }
  const image = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
  if (image) {
    const src = safeImageSrc(image[2]);
    if (!src) return null;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        key={key}
        src={src}
        alt={image[1]}
        width={1200}
        height={800}
        loading="lazy"
        className="w-full h-auto rounded-2xl"
      />
    );
  }
  if (block.startsWith("@[")) {
    const media = parseMedia(block);
    if (!media) return null;
    if (media.kind === "calculator") return <NoShowCalculator key={key} />;
    if (media.kind === "audio") {
      return (
        <figure key={key} className="rounded-2xl border border-cream-300 bg-cream-100 p-5">
          <figcaption className="mb-3 text-sm font-bold text-ink-900">{media.title}</figcaption>
          <audio controls preload="none" src={media.src} className="w-full" />
        </figure>
      );
    }
    return (
      <figure key={key}>
        <iframe
          src={media.embedUrl}
          title={media.title}
          loading="lazy"
          allowFullScreen
          className="aspect-video w-full rounded-2xl border-0"
        />
        <figcaption className="mt-2 text-sm text-ink-700">{media.caption}</figcaption>
      </figure>
    );
  }
  const table = parseTable(block);
  if (table) {
    return (
      <div key={key} className="overflow-x-auto rounded-2xl border border-cream-300">
        <table className="w-full text-sm text-ink-700 leading-relaxed">
          <thead className="bg-cream-100 text-ink-900">
            <tr>
              {table.head.map((cell, j) => (
                <th key={j} scope="col" className="px-4 py-3 text-right font-bold">
                  {inline(cell)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr key={r} className="border-t border-cream-200">
                {row.map((cell, j) => (
                  <td key={j} className="px-4 py-3 align-top">
                    {inline(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const lines = block.split("\n");
  if (lines.every((l) => l.startsWith("- "))) {
    return (
      <ul key={key} className="list-disc pr-6 space-y-2 text-ink-700 leading-loose">
        {lines.map((l, j) => (
          <li key={j}>{inline(l.slice(2))}</li>
        ))}
      </ul>
    );
  }
  return (
    <p key={key} className="text-ink-700 leading-loose">
      {inline(block)}
    </p>
  );
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const posts = await getPublishedPosts();
  const related = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const cta = ctaForPost(post.slug, post.category);
  // کادر کوتاه وسط مقاله، پیش از سومین تیتر (پس از بخش دوم)؛ در مقاله‌ی کوتاه نمایش داده نمی‌شود.
  const headings = post.body.flatMap((b, i) => (b.startsWith("## ") ? [i] : []));
  const midCtaAt = headings.length > 3 ? headings[2] : -1;

  return (
    <main>
      <article>
        <header className="pt-32 pb-12 bg-cream-100 border-b border-cream-200">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="مسیر صفحه" className="text-sm text-ink-400 mb-6">
              <Link href="/blog" className="hover:text-brand-600">
                بلاگ
              </Link>
              <span className="mx-2">/</span>
              <span className="text-ink-700">{post.category}</span>
            </nav>

            <h1 className="text-4xl md:text-5xl font-black text-ink-900 mb-4 leading-tight">
              {post.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-400">
              <span className="text-brand-600 font-medium">{post.category}</span>
              <span>{post.date}</span>
              <span>{post.readingTime} مطالعه</span>
            </div>
          </div>
        </header>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          {post.cover ? (
            <Figure
              src={post.cover}
              alt={`تصویر شاخص ${post.title}`}
              placeholder=""
              className="aspect-[16/9] rounded-2xl"
              priority
              sizes="(max-width: 768px) 100vw, 768px"
            />
          ) : (
            <BlogCover
              category={post.category}
              className="aspect-[16/9] w-full rounded-2xl"
            />
          )}
        </div>

        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-lg text-ink-700 leading-relaxed mb-8 font-medium">
            {post.excerpt}
          </p>
          <script {...jsonLdScriptProps(articleSchema(post))} />
          <div className="space-y-6">
            {post.body.map((block, i) =>
              i === midCtaAt ? (
                <Fragment key={i}>
                  <aside className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
                    <p className="mb-3 font-bold text-ink-900">{cta.title}</p>
                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <a
                        href={trialUrl}
                        className="gradient-primary rounded-xl px-5 py-3 font-bold text-white transition-opacity hover:opacity-90"
                      >
                        ۱۴ روز رایگان امتحان کنید
                      </a>
                      <Link href={cta.href} className="font-bold text-brand-600 underline underline-offset-4">
                        {cta.label}
                      </Link>
                    </div>
                  </aside>
                  {renderBlock(block, i)}
                </Fragment>
              ) : (
                renderBlock(block, i)
              ),
            )}
          </div>

          <div className="mt-12 rounded-2xl border border-brand-100 bg-brand-50 p-6">
            <h2 className="text-lg font-black text-ink-900 mb-2">{cta.title}</h2>
            <p className="text-ink-700 text-sm leading-relaxed mb-4">{cta.text}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="inline-block gradient-primary text-white px-6 py-3 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
              >
                درخواست دمو رایگان
              </Link>
              <Link
                href={cta.href}
                className="inline-block rounded-xl border border-brand-200 bg-white px-5 py-3 text-sm font-bold text-brand-600 hover:bg-brand-50"
              >
                {cta.label}
              </Link>
              <Link href="/pricing" className="text-sm text-ink-700 underline underline-offset-4 hover:text-brand-600">
                تعرفه‌ها
              </Link>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
      <section className="py-16 bg-cream-100 border-t border-cream-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-black text-ink-900 mb-8">
            مطالب مرتبط
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item, i) => (
              <Reveal key={item.slug} delay={i * 80}>
                <Link
                  href={`/blog/${item.slug}`}
                  className="group block bg-white rounded-2xl border border-cream-300 p-5 hover:shadow-md transition-shadow"
                >
                  <span className="text-xs text-brand-600 font-medium">
                    {item.category}
                  </span>
                  <h3 className="text-base font-bold text-ink-900 mt-2 mb-2 group-hover:text-brand-600 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-ink-400 text-sm leading-relaxed">
                    {item.excerpt}
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      )}

      <NewsletterCta />
    </main>
  );
}
