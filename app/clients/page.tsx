import type { Metadata } from "next";
import { trialUrl, whatsappDemoHref } from "@/app/lib/site";
import PageHero from "@/app/components/PageHero";
import FinalCta from "@/app/components/FinalCta";
import {
  IconChart,
  IconCalendar,
  IconChat,
  IconClock,
  IconShield,
} from "@/app/components/Icons";
import Reveal from "@/app/components/Reveal";

export const metadata: Metadata = {
  title: "نتایج و سنجش | مدیلینک",
  description:
    "در ۱۴ روز آزمایشی مدیلینک چه چیزهایی را روی کلینیک خودتان می‌بینید، و دعوت از اولین کلینیک‌ها.",
  alternates: { canonical: "/clients" },
};

/*
 * این صفحه پیش‌تر لوگوی هشت کلینیک ساختگی و سه «داستان موفقیت» با ارقام
 * قبل/بعد نشان می‌داد که هیچ‌کدام واقعی نبودند. ادعای آماری ساختگی در
 * حوزه‌ی سلامت هم گمراه‌کننده است و هم مسئولیت حقوقی دارد.
 *
 * تا وقتی داده‌ی واقعی و رضایت کتبی مشتری در دست نیست، صفحه به چیزی
 * می‌پردازد که همین حالا راست است: اینکه چه چیزی را می‌سنجیم و چطور
 * گزارش می‌دهیم.
 */

const metrics = [
  {
    Icon: IconCalendar,
    tone: "bg-brand-50 text-brand-600",
    title: "نرخ عدم‌حضور",
    body: "چند درصد نوبت‌ها بیمار نیامده؛ اول وضعیت فعلی را ثبت می‌کنیم تا بعد از راه افتادن یادآوری پیامکی بشود مقایسه کرد.",
  },
  {
    Icon: IconClock,
    tone: "bg-good-50 text-good-600",
    title: "زمان صرف‌شده‌ی تیم",
    body: "ساعت‌هایی که منشی صرف تماس، یادآوری و ثبت دستی می‌کند و چه سهمی از آن خودکار شده است.",
  },
  {
    Icon: IconChat,
    tone: "bg-violet-50 text-violet-500",
    title: "رزرو آنلاین",
    body: "چند نوبت را بیمار خودش آنلاین گرفته، چندتایش بیرون از ساعت کاری، و منشی چقدر طول کشیده تا تأییدشان کند.",
  },
  {
    Icon: IconChart,
    tone: "bg-cool-50 text-cool-500",
    title: "بازگشت بیمار",
    body: "نسبت بیمارانی که برای درمان بعدی برمی‌گردند و فاصله‌ی میان مراجعه‌ها.",
  },
];

const method = [
  {
    step: "۱",
    title: "ثبت وضعیت پایه",
    body: "پیش از فعال‌سازی، وضعیت فعلی شاخص‌ها ثبت می‌شود. بدون نقطه‌ی شروع، هیچ ادعایی درباره‌ی بهبود معنا ندارد.",
  },
  {
    step: "۲",
    title: "اندازه‌گیری پیوسته",
    body: "آمار از روز اول خودبه‌خود در پنل جمع می‌شود و لازم نیست کسی دستی حساب کند.",
  },
  {
    step: "۳",
    title: "گزارش ماهانه به خود شما",
    body: "عددها در داشبورد خودتان است. لازم نیست حرف ما را باور کنید؛ گزارش را می‌بینید.",
  },
];

export default function ClientsPage() {
  return (
    <main>
      <PageHero
        badge="نتایج و سنجش"
        title="در ۱۴ روز آزمایشی"
        highlight="چه چیزی را می‌بینید"
        description="مدیلینک تازه راه افتاده و هنوز عدد مشتری نداریم که نشان بدهیم. به‌جایش می‌گوییم در دوره‌ی آزمایشی چه چیزهایی را روی کلینیک خودتان می‌بینید."
      />

      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black text-ink-900 mb-4 text-center">
            آنچه در دوره‌ی آزمایشی می‌سنجیم
          </h2>
          <p className="text-ink-400 text-center max-w-xl mx-auto mb-12 text-base leading-relaxed">
            این چهار مورد را از روز اول در گزارش‌های پنل خودتان می‌بینید.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {metrics.map(({ Icon, title, body, tone }, i) => (
              <Reveal
                key={title}
                delay={i * 90}
                className="group bg-cream-100 rounded-2xl p-6 border border-cream-200"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 ${tone}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-ink-900 mb-2">
                  {title}
                </h3>
                <p className="text-ink-400 text-sm leading-relaxed">{body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-cream-100 border-y border-cream-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black text-ink-900 mb-12 text-center">
            چطور می‌سنجیم
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {method.map((m, i) => (
              <Reveal
                as="li"
                key={m.step}
                delay={i * 100}
                className="bg-white rounded-2xl p-6 border border-cream-300"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl gradient-primary text-lg font-black text-white">
                  {m.step}
                </span>
                <h3 className="text-base font-bold text-ink-900 mb-2">
                  {m.title}
                </h3>
                <p className="text-ink-400 text-sm leading-relaxed">
                  {m.body}
                </p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal className="rounded-2xl border border-brand-100 bg-brand-50 p-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-brand-600">
              <IconShield className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black text-ink-900 mb-3">
              جای اولین کلینیک‌ها خالی است
            </h2>
            <p className="text-ink-700 text-sm leading-relaxed mb-4">
              دنبال چند کلینیک پوست، مو، لیزر یا دندانپزشکی هستیم که جزو اولین
              کلینیک‌های مدیلینک باشند. راه‌اندازی و آوردن اطلاعات قبلی را خودمان
              انجام می‌دهیم، هر هفته حالتان را می‌پرسیم و هر ایرادی ببینید زود
              درست می‌کنیم. چیزهایی هم که می‌خواهید زودتر به نرم‌افزار اضافه
              می‌شود.
            </p>
            <p className="text-ink-700 text-sm leading-relaxed">
              هر نتیجه‌ای که بعدها اینجا بیاید، از آمار واقعی همان کلینیک‌هاست و
              فقط با اجازه‌ی کتبی خودشان منتشر می‌شود.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={trialUrl}
                className="inline-block gradient-primary text-white px-6 py-3 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
              >
                ثبت‌نام و شروع رایگان
              </a>
              <a
                href={whatsappDemoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block border-2 border-brand-300 text-brand-600 px-6 py-3 rounded-xl text-sm font-bold hover:bg-brand-50 transition-colors"
              >
                پیام در واتساپ
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <FinalCta />
    </main>
  );
}
