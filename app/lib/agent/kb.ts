import "server-only";
import { products } from "@/app/lib/products";
import { services } from "@/app/lib/services";
import { packages, formatToman } from "@/app/lib/packages";
import { faqGroups } from "@/app/lib/faq";
import { pricingFaqs } from "@/app/lib/pricing";
import { contact, trialUrl, TRIAL_DAYS, siteUrl } from "@/app/lib/site";
import { createAppDbServiceClient } from "@/app/lib/app-db/server";

// دانشِ ایجنت دو منبع دارد: (۱) محتوای خودِ سایت (محصول، تعرفه، سؤال‌ها) که همیشه با سایت هم‌خوان است؛
// (۲) جدول agent_kb که مؤسس از تلگرام اضافه یا اصلاح می‌کند و بر محتوای سایت مقدم است.

export type KbDoc = { slug: string; title: string; body: string };

function packagesText(): string {
  return packages
    .map((p) => {
      const tiers = p.tiers
        .map((t) => {
          const price = t.amountToman != null ? `${formatToman(t.amountToman)}${t.billing === "monthly" ? " (ماهانه)" : ""}` : t.priceNote ?? "استعلامی";
          return `- ${t.label}: ${price}${t.description ? ` — ${t.description}` : ""}`;
        })
        .join("\n");
      return `${p.title}${p.note ? ` (${p.note})` : ""}\n${tiers}`;
    })
    .join("\n\n");
}

export function siteDocs(): KbDoc[] {
  const docs: KbDoc[] = [];
  for (const p of [...products, ...services]) {
    docs.push({
      slug: `site-${p.slug}`,
      title: p.title,
      body: [
        p.tagline,
        p.description,
        p.comingSoon ? "وضعیت: به‌زودی (هنوز فعال نیست)." : "",
        "امکانات: " + p.features.join("؛ "),
        p.faqs.map((f) => `س: ${f.q}\nج: ${f.a}`).join("\n"),
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }
  docs.push({ slug: "site-pricing", title: "تعرفه‌ها", body: packagesText() + "\n\n" + pricingFaqs.map((f) => `س: ${f.q}\nج: ${f.a}`).join("\n") });
  for (const g of faqGroups) {
    docs.push({ slug: `site-faq-${docs.length}`, title: `سؤال‌های پرتکرار: ${g.title}`, body: g.items.map((f) => `س: ${f.q}\nج: ${f.a}`).join("\n") });
  }
  return docs;
}

/** خلاصه‌ای که همیشه در پرامپت هست، حتی اگر جست‌وجو چیزی پیدا نکند. */
export function coreFacts(): string {
  const list = products.map((p) => `- ${p.title}${p.comingSoon ? " (به‌زودی)" : ""}: ${p.tagline}`).join("\n");
  return [
    "مدیلینک نرم‌افزار نوبت‌دهی و مدیریت بیماران برای مطب و کلینیک (پوست، مو، لیزر، دندان‌پزشکی و…) است، به‌علاوه‌ی خدمات سایت و سئوی پزشکی.",
    `محصولات:\n${list}`,
    `تعرفه‌ها:\n${packagesText()}`,
    `دوره‌ی آزمایشی: ${TRIAL_DAYS} روز رایگان، بدون کارت بانکی، با ثبت‌نام در ${trialUrl}`,
    `راه ارتباط با تیم: فقط پیام در واتساپ ${contact.phone} (${contact.whatsapp}) یا ثبت‌نام در سایت ${siteUrl}. تیم تماس تلفنی نمی‌گیرد.`,
  ].join("\n\n");
}

export async function founderDocs(): Promise<KbDoc[]> {
  try {
    const db = createAppDbServiceClient();
    const { data } = await db.from("agent_kb").select("slug, title, body").eq("active", true).limit(100);
    return (data ?? []) as KbDoc[];
  } catch {
    return [];
  }
}

const norm = (s: string) =>
  s
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌ً-ٟ]/g, " ")
    .toLowerCase();

const STOP = new Set(["و", "در", "به", "از", "که", "این", "را", "با", "برای", "است", "هست", "یه", "یک", "چی", "چه", "آیا", "من", "ما", "شما", "میشه", "می", "هم"]);

function words(s: string) {
  return norm(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

/** ساده و قابل‌پیش‌بینی: هم‌پوشانی کلمه‌ها؛ دانش مؤسس امتیاز بیشتری دارد. */
export async function searchKb(query: string, limit = 4): Promise<KbDoc[]> {
  const q = new Set(words(query));
  const founder = await founderDocs();
  const all = [...founder.map((d) => ({ d, boost: 2 })), ...siteDocs().map((d) => ({ d, boost: 0 }))];
  const scored = all
    .map(({ d, boost }) => {
      const w = words(`${d.title} ${d.title} ${d.body}`);
      let hits = 0;
      for (const x of w) if (q.has(x)) hits++;
      return { d, score: hits ? hits + boost : 0 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  // دانش مؤسس کوتاه است و اولویت دارد؛ همیشه همه‌اش (تا ۶ مورد) می‌آید.
  const picked = new Map<string, KbDoc>();
  for (const d of founder.slice(0, 6)) picked.set(d.slug, d);
  for (const x of scored) {
    if (picked.size >= limit + Math.min(founder.length, 6)) break;
    picked.set(x.d.slug, x.d);
  }
  return [...picked.values()].map((d) => ({ ...d, body: d.body.slice(0, 2000) }));
}
