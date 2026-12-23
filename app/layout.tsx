import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { siteUrl, contact, socials } from "./lib/site";
import SiteChrome from "./components/SiteChrome";
import GtmFallback from "./components/GtmFallback";
import PageSchema from "./components/PageSchema";
import { GTM_ID, GTM_HEAD_SNIPPET } from "./lib/gtm";
import { jsonLdScriptProps } from "./lib/json-ld";

// Google Tag Manager: قطعه‌ی رسمی در app/lib/gtm.ts. عمداً <script> ساده‌ی درون <head> است، نه next/script:
// next/script با strategy="afterInteractive" فقط بعد از Hydration در مرورگر تزریق می‌شود (در HTMLِ خام اصلاً <script>
// نیست و ابزارهای تأیید/Tag Assistant آن را نمی‌بینند)، و با "beforeInteractive" هم بدنه در صفِ __next_s می‌نشیند و
// دیرتر اجرا می‌شود. این لایه‌ی ریشه برای «همه‌ی» مسیرها یک بار رندر می‌شود (admin و not-found هم زیر همین layout
// هستند)، پس GTM هیچ‌جا دوبار بارگذاری نمی‌شود.

// Shabnam نسخه‌ی Black ندارد؛ فایل Bold برای وزن ۹۰۰ هم اعلام می‌شود تا
// مرورگر به‌جای ضخیم‌سازی مصنوعی (که در فارسی بد رندر می‌شود) از گلیف واقعی
// استفاده کند. یعنی font-black و font-bold یک شکل دیده می‌شوند.
const shabnam = localFont({
  src: [
    { path: "./fonts/Shabnam-Thin.woff2", weight: "100", style: "normal" },
    { path: "./fonts/Shabnam-Light.woff2", weight: "300", style: "normal" },
    { path: "./fonts/Shabnam.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Shabnam-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Shabnam-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Shabnam-Bold.woff2", weight: "900", style: "normal" },
  ],
  display: "swap",
  variable: "--font-shabnam",
});

const title =
  "مدیلینک | نرم‌افزار نوبت‌دهی، پرونده و مدیریت کلینیک (دستیار هوش مصنوعی به‌زودی)";
const description =
  "یک نرم‌افزار برای کل کلینیک: نوبت‌دهی آنلاین، پرونده‌ی بیمار، صندوق و حسابداری، چند پزشک و چند شعبه و گزارش‌های کلینیک. دستیار هوش مصنوعی برای جواب دادن به بیمار هم به‌زودی اضافه می‌شود.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  keywords: [
    "هوش مصنوعی پزشکی",
    "اتوماسیون کلینیک",
    "نرم‌افزار مدیریت کلینیک",
    "نوبت‌دهی آنلاین کلینیک",
    "ربات پاسخ‌گوی بیمار",
    "مدیلینک",
  ],
  alternates: { canonical: "/" },
  verification: {
    google: [
      "sEkBpXcec5SVNzDMLkFdpjy6IOXIiZJFA59WAhzFIKs",
      "SQ4XYORRgu5JnZH0C1-BWfXHMnC4hMVecG83IHxt2ys",
      "lODv7Apso_g1A021qPZXSn1S9znUnQKfguOWZcOPyEo",
    ],
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: siteUrl,
    siteName: "مدیلینک",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f2793f",
};

/* اسکیمای سازمان و نرم‌افزار — بند ۶ بریف. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}#organization`,
      name: "مدیلینک",
      url: siteUrl,
      // app/apple-icon.tsx renders the 180px brand mark — the only square logo asset the site serves.
      logo: { "@type": "ImageObject", url: `${siteUrl}/apple-icon`, width: 180, height: 180 },
      description,
      areaServed: "IR",
      sameAs: socials.map((s) => s.href),
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: contact.phoneHref.replace("tel:", ""),
        availableLanguage: ["fa"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
      url: siteUrl,
      name: "مدیلینک",
      inLanguage: "fa-IR",
      publisher: { "@id": `${siteUrl}#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}#software`,
      name: "مدیلینک — نرم‌افزار مدیریت مطب و کلینیک",
      url: siteUrl,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Medical practice management",
      operatingSystem: "Web",
      inLanguage: "fa-IR",
      description,
      featureList: [
        "مدیریت کلینیک و مطب",
        "نوبت‌دهی خودکار",
        "ربات پاسخ‌گوی بیماران",
        "پرونده و پیگیری بیمار",
        "گزارش‌های هوشمند",
      ],
      audience: { "@type": "BusinessAudience", audienceType: "پزشکان، مطب‌ها و کلینیک‌ها" },
      publisher: { "@id": `${siteUrl}#organization` },
      offers: {
        "@type": "Offer",
        url: `${siteUrl}/pricing`,
        name: "اتوماسیون مطب — مطب تک‌پزشک (ماهانه)",
        price: "30000000",
        priceCurrency: "IRR",
        priceSpecification: {
          "@type": "UnitPriceSpecification",
          price: "30000000",
          priceCurrency: "IRR",
          unitText: "ماهانه",
          valueAddedTaxIncluded: false,
        },
        availability: "https://schema.org/InStock",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" className={shabnam.variable}>
      <head>
        {/* Google Tag Manager — head (دستور رسمی گوگل: تا حد امکان بالای head) */}
        <script id="gtm-script" dangerouslySetInnerHTML={{ __html: GTM_HEAD_SNIPPET }} />
        {/* End Google Tag Manager */}
      </head>
      <body>
        {/* Google Tag Manager (noscript) — فوراً بعد از بازشدنِ body */}
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <SiteChrome>{children}</SiteChrome>
        <GtmFallback />
        <PageSchema />
        <script {...jsonLdScriptProps(jsonLd)} />
      </body>
    </html>
  );
}
