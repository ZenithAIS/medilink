import Image from "next/image";
import Reveal from "./Reveal";

/**
 * امکاناتی که در پنل هست ولی قبلاً روی سایت نبود.
 * هر مورد با MEDILINK_PROJECT_CONTEXT.md و marketing/system-gaps.md چک شده؛
 * آنچه هنوز به دست کلینیک نمی‌رسد برچسب «به‌زودی» دارد.
 * تصویرها فریم ویدیوهای دمو با داده‌ی ساختگی (کلینیک نمونه) هستند.
 */
const screens = [
  {
    src: "/images/screens/01-online-booking.jpg",
    title: "رزرو آنلاین بیمار",
    body: "بیمار شعبه، پزشک، خدمت و ساعت را خودش انتخاب می‌کند؛ شب و روز.",
  },
  {
    src: "/images/screens/02-reception-panel.jpg",
    title: "صف درخواست‌های منشی",
    body: "هر درخواست رزرو در پنل منشی می‌نشیند و با یک کلیک تأیید می‌شود.",
  },
  {
    src: "/images/screens/03-patient-record.jpg",
    title: "پرونده‌ی کامل بیمار",
    body: "ویزیت‌ها، شکایت، تشخیص، نسخه و دوره‌های درمان با جلسه‌های انجام‌شده.",
  },
  {
    src: "/images/screens/04-multi-doctor-branch.jpg",
    title: "چند پزشک و چند شعبه",
    body: "نوبت همه‌ی پزشک‌ها کنار هم؛ منشی هر شعبه فقط شعبه‌ی خودش را می‌بیند.",
  },
  {
    src: "/images/screens/05-monthly-reports.jpg",
    title: "گزارش‌های کلینیک",
    body: "ویزیت‌های ماه، بیمارهای تازه و برگشتی و روند شش ماه اخیر.",
  },
];

const more: { title: string; body: string; soon?: boolean }[] = [
  { title: "رضایت‌نامه‌ی دیجیتال", body: "بیمار فرم رضایت را با یک لینک روی گوشی خودش می‌خواند و امضا می‌کند." },
  { title: "صندوق و حسابداری", body: "دریافتی‌ها و پرداخت‌های کلینیک در همان پنل." },
  { title: "انبار", body: "موجودی مواد و اقلام مصرفی کلینیک را نگه می‌دارد." },
  { title: "حقوق پرسنل", body: "حقوق و دستمزد کارکنان کلینیک کنار بقیه‌ی حساب‌ها." },
  { title: "دسترسی جدا برای مدیر و منشی", body: "هر نفر با حساب خودش وارد می‌شود و فقط شعبه‌ها و بخش‌های خودش را می‌بیند." },
  { title: "ویجت رزرو برای سایت کلینیک", body: "با یک تکه کد، فرم رزرو روی سایت خودتان می‌نشیند." },
  { title: "باشگاه مشتریان", body: "فهرست بیماران عضو باشگاه و گروه‌بندی آن‌ها." },
  { title: "اپ آیفون کلینیک", body: "نوبت‌ها و بیماران روی گوشی؛ ساخته شده و به‌زودی در App Store.", soon: true },
  { title: "اپ بیمار", body: "بیمار نوبت‌ها و سوابقش را در اپ خودش می‌بیند.", soon: true },
  { title: "یادآوری پیامکی نوبت", body: "در حال راه‌اندازی با sms.ir؛ به‌زودی خودکار ارسال می‌شود.", soon: true },
  { title: "دستیار هوش مصنوعی و واتساپ", body: "جواب دادن به پیام بیمار و اتصال واتساپ در حال ساخت است.", soon: true },
];

export default function FeatureShowcase() {
  return (
    <section id="features" className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-4xl md:text-5xl font-black text-ink-900 mb-4">
            داخل پنل مدیلینک
            <br />
            <span className="gradient-text">چه چیزهایی هست؟</span>
          </h2>
          <p className="text-ink-400 max-w-2xl mx-auto text-base leading-relaxed">
            این تصویرها از خود پنل گرفته شده، با اطلاعات یک کلینیک نمونه.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          {screens.map((s, i) => (
            <Reveal key={s.src} delay={i * 80} className="flex flex-col">
              <div className="relative aspect-[9/16] overflow-hidden rounded-2xl border border-cream-300 bg-cream-100 shadow-sm">
                <Image
                  src={s.src}
                  alt={s.title}
                  fill
                  sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 20vw"
                  className="object-cover"
                />
              </div>
              <h3 className="mt-3 text-sm font-bold text-ink-900">{s.title}</h3>
              <p className="mt-1 text-xs text-ink-400 leading-relaxed">{s.body}</p>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {more.map((m, i) => (
            <Reveal
              key={m.title}
              delay={(i % 6) * 60}
              className="rounded-2xl border border-cream-200 bg-cream-100 p-5"
            >
              <h3 className="text-base font-bold text-ink-900 mb-1 flex items-center gap-2">
                {m.title}
                {m.soon && (
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-500">
                    به‌زودی
                  </span>
                )}
              </h3>
              <p className="text-sm text-ink-400 leading-relaxed">{m.body}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-16 max-w-4xl mx-auto">
          <h3 className="text-2xl font-black text-ink-900 mb-4 text-center">
            یک دور کامل در پنل، در یک ویدیو
          </h3>
          <div className="overflow-hidden rounded-2xl border border-cream-300 shadow-xl bg-ink-900">
            <video
              src="/videos/medilink-walkthrough.mp4"
              poster="/images/screens/06-full-walkthrough.jpg"
              controls
              muted
              playsInline
              preload="none"
              className="w-full aspect-video"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
