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
      wordCount: post.body.filter((b) => !b.startsWith("@[")).join(" ").split(/\s+/).filter(Boolean).length,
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
  for (const block of post.body) {
    const node = mediaSchema(block, url);
    if (node) graph.push(node);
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

export type Media =
  | { kind: "video"; id: string; title: string; caption: string; thumb: string; date: string; duration: string; embedUrl: string }
  | { kind: "audio"; src: string; title: string; duration: string }
  | { kind: "calculator"; name: "no-show" };

/**
 * بلوکِ رسانه: `@[video](شناسه‌ی آپارات|عنوان|توضیح|تصویر|تاریخ ISO|مدت ISO)`، `@[audio](آدرس|عنوان|مدت ISO)` یا `@[calculator](no-show)`.
 * آدرسِ iframe همیشه از شناسه ساخته می‌شود و صدا فقط از خودِ سایت پخش می‌شود؛ متنِ مقاله نمی‌تواند iframe یا میزبانِ دلخواه وارد کند.
 */
export function parseMedia(block: string): Media | null {
  const m = block.match(/^@\[(video|audio|calculator)\]\((.+)\)$/);
  if (!m) return null;
  const a = m[2].split("|").map((x) => x.trim());
  if (m[1] === "calculator") return a[0] === "no-show" ? { kind: "calculator", name: "no-show" } : null;
  if (m[1] === "audio") {
    const target = classifyHref(a[0]);
    return target?.local ? { kind: "audio", src: target.href, title: a[1] ?? "", duration: a[2] ?? "" } : null;
  }
  if (!/^[a-z0-9]{5,12}$/i.test(a[0])) return null;
  return {
    kind: "video",
    id: a[0],
    title: a[1] ?? "",
    caption: a[2] ?? "",
    thumb: safeImageSrc(a[3] ?? "") ?? "",
    date: a[4] ?? "",
    duration: a[5] ?? "",
    embedUrl: `https://www.aparat.com/video/video/embed/videohash/${a[0]}/vt/frame`,
  };
}

/** اسکیمای ویدیو، صدا و ابزارِ داخلِ مقاله. */
function mediaSchema(block: string, url: string): Record<string, unknown> | null {
  const media = parseMedia(block);
  if (!media) return null;
  if (media.kind === "video") {
    if (!media.thumb || !media.date) return null;
    return {
      "@type": "VideoObject",
      name: media.title,
      description: media.caption || media.title,
      thumbnailUrl: [media.thumb],
      uploadDate: media.date,
      ...(media.duration ? { duration: media.duration } : {}),
      embedUrl: media.embedUrl,
    };
  }
  if (media.kind === "audio") {
    return {
      "@type": "AudioObject",
      name: media.title,
      contentUrl: `https://medilinkapp.online${media.src}`,
      encodingFormat: "audio/mpeg",
      ...(media.duration ? { duration: media.duration } : {}),
      inLanguage: "fa-IR",
    };
  }
  return {
    "@type": "WebApplication",
    name: "ماشین‌حساب نوبت‌های خالی کلینیک",
    url: `${url}#no-show-calculator`,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    inLanguage: "fa-IR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}
