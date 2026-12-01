import type { Post } from "./blog";

/**
 * منطقِ خالصِ رندرِ مقاله (بدون React) تا آزمون‌پذیر باشد. متنِ مقاله از پنل ادمین/DB می‌آید و «غیرقابل‌اعتماد» فرض می‌شود.
 */

export type LinkTarget = { local: boolean; href: string };

const SITE_HOSTS = new Set(["medilinkapp.online", "www.medilinkapp.online"]);

/**
 * فقط دو شکلِ لینک مجاز است: مسیرِ داخلیِ تک‌اسلش («/x») یا https. هر چیز دیگر (javascript:، data:، `//host`، `/\host`، http:،
 * userinfo، رشته‌ی خراب) null است و فقط برچسبِ متن نشان داده می‌شود. تشخیصِ «داخلی» با میزبانِ دقیق (نه startsWith) انجام می‌شود،
 * پس `https://medilinkapp.online.evil.com` داخلی حساب نمی‌شود.
 */
export function classifyHref(raw: string): LinkTarget | null {
  const href = raw.trim();
  if (href.startsWith("/")) {
    if (href.startsWith("//") || href.startsWith("/\\") || /[\u0000-\u001f\u007f\\]/.test(href)) return null;
    return { local: true, href };
  }
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (SITE_HOSTS.has(url.hostname)) return { local: true, href: url.pathname + url.search + url.hash || "/" };
  return { local: false, href: url.toString() };
}

/** آدرسِ تصویرِ مقاله: همان قاعده‌ی لینک (مسیر داخلی یا https)؛ در غیر این صورت null و تصویر رندر نمی‌شود. */
export function safeImageSrc(raw: string): string | null {
  const target = classifyHref(raw);
  return target ? target.href : null;
}

/** متن ساده برای اسکیما: لینک‌ها و علامت پررنگ حذف می‌شوند. */
export function plain(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*/g, "");
}

// سؤال‌های بخش «سوالات متداول» (تیترهای ### بعد از آن) برای FAQPage استخراج می‌شوند.
export function articleSchema(post: Post) {
  const url = `https://medilinkapp.online/blog/${post.slug}`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      image: post.cover
        ? (post.cover.startsWith("http") ? post.cover : `https://medilinkapp.online${post.cover}`)
        : "https://medilinkapp.online/opengraph-image",
      ...(post.publishedAt ? { datePublished: post.publishedAt, dateModified: post.publishedAt } : {}),
      inLanguage: "fa-IR",
      url,
      wordCount: post.body.join(" ").split(/\s+/).filter(Boolean).length,
      articleSection: post.category,
      isPartOf: { "@id": "https://medilinkapp.online#website" },
      about: { "@id": "https://medilinkapp.online#software" },
      speakable: { "@type": "SpeakableSpecification", xpath: ["/html/head/title", "/html/head/meta[@name='description']/@content"] },
      // WebPage/BreadcrumbList come from PageSchema and Organization from the layout — link by @id, don't repeat.
      mainEntityOfPage: { "@id": `${url}#webpage` },
      author: { "@id": "https://medilinkapp.online#organization" },
      publisher: { "@id": "https://medilinkapp.online#organization" },
    },
  ];
  const faqStart = post.body.findIndex((b) => b.startsWith("## سوالات متداول"));
  if (faqStart >= 0) {
    const faq: Record<string, unknown>[] = [];
    for (let i = faqStart + 1; i < post.body.length && !post.body[i].startsWith("## "); i++) {
      const next = post.body[i + 1];
      if (post.body[i].startsWith("### ") && next && !next.startsWith("#")) {
        faq.push({
          "@type": "Question",
          name: post.body[i].slice(4),
          acceptedAnswer: { "@type": "Answer", text: plain(next) },
        });
      }
    }
    if (faq.length) graph.push({ "@type": "FAQPage", mainEntity: faq });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

export type Table = { head: string[]; rows: string[][] };

function tableCells(line: string) {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

/**
 * جدولِ مارک‌داونِ GFM (همه‌ی خطوطِ بلوک با «|» شروع می‌شوند و خطِ دوم جداکننده‌ی «| --- |» است) یا null.
 * سلول‌ها متنِ خام‌اند و مثل پاراگراف با inline رندر می‌شوند؛ ردیفِ کوتاه/بلند به تعدادِ ستون‌های سرتیتر هم‌تراز می‌شود.
 */
export function parseTable(block: string): Table | null {
  const lines = block.split("\n").map((l) => l.trim());
  if (lines.length < 2 || !lines.every((l) => l.startsWith("|"))) return null;
  const head = tableCells(lines[0]);
  const sep = tableCells(lines[1]);
  if (sep.length !== head.length || !sep.every((c) => /^:?-{3,}:?$/.test(c))) return null;
  const rows = lines.slice(2).map((l) => {
    const cells = tableCells(l);
    return head.map((_, i) => cells[i] ?? "");
  });
  return { head, rows };
}
