import { getPackage } from "./packages";
import { siteUrl } from "./site";

// هر صفحه فقط یک SoftwareApplication دارد: صفحه‌ی اصلی و تعرفه‌ها همین گره، صفحه‌ی هر محصول گره‌ی خودش.
const tomans = (getPackage("clinic-automation")?.tiers ?? []).flatMap((t) => (t.amountToman ? [t.amountToman] : []));

/** بازه‌ی واقعی قیمت پنل (ریال، ماهانه) از packages.ts. */
export const softwareOffer = {
  "@type": "AggregateOffer",
  url: `${siteUrl}/pricing`,
  priceCurrency: "IRR",
  lowPrice: String(Math.min(...tomans) * 10),
  highPrice: String(Math.max(...tomans) * 10),
  offerCount: tomans.length,
};

export const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": `${siteUrl}#software`,
  name: "مدیلینک — نرم‌افزار مدیریت مطب و کلینیک",
  url: siteUrl,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Medical practice management",
  operatingSystem: "Web",
  inLanguage: "fa-IR",
  description:
    "نرم‌افزار مدیریت کلینیک مدیلینک: نوبت‌دهی آنلاین، پرونده‌ی بیمار، صندوق و گزارش برای چند پزشک و چند شعبه، همه در یک پنل.",
  featureList: [
    "مدیریت کلینیک و مطب",
    "نوبت‌دهی خودکار",
    "ربات پاسخ‌گوی بیماران",
    "پرونده و پیگیری بیمار",
    "گزارش‌های هوشمند",
  ],
  audience: { "@type": "BusinessAudience", audienceType: "پزشکان، مطب‌ها و کلینیک‌ها" },
  publisher: { "@id": `${siteUrl}#organization` },
  offers: softwareOffer,
};
