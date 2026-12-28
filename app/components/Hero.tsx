import Link from "next/link";
import { trialUrl } from "@/app/lib/site";
import DemoRequestButton from "./DemoRequestButton";
import Figure from "./Figure";
import DashboardMockup from "./DashboardMockup";
/** اگر اسکرین‌شات واقعی محصول آماده شد، مسیرش را اینجا بگذارید؛
 *  در غیر این صورت موکاپ برداری DashboardMockup نمایش داده می‌شود. */
const heroImage: string | undefined = undefined;

export default function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden pt-28 pb-20 lg:pt-36 lg:pb-28"
    >
      <div className="animate-float-slow absolute top-10 right-0 w-72 h-72 bg-brand-100 rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
      <div
        className="animate-float-slow absolute bottom-0 left-0 w-72 h-72 bg-violet-50 rounded-full mix-blend-multiply filter blur-3xl opacity-60"
        style={{ animationDelay: "3s" }}
      ></div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-right">
            <div className="inline-flex items-center gap-2 bg-brand-50 border border-brand-100 text-brand-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <span className="w-2 h-2 bg-brand-400 rounded-full animate-pulse-ring"></span>
              برای کلینیک‌های پوست، مو، لیزر و دندانپزشکی
            </div>

            <h1 className="text-4xl md:text-5xl font-black text-ink-900 mb-6 leading-tight">
              نرم‌افزار مدیریت کلینیک مدیلینک
              <br />
              <span className="gradient-text">نوبت‌دهی، پرونده و صندوق در یک پنل</span>
            </h1>

            <p className="text-lg text-ink-700 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
              بیمار خودش آنلاین نوبت می‌گیرد، منشی نوبت همه‌ی پزشک‌ها و شعبه‌ها
              را در یک تقویم می‌بیند و پرونده، صندوق و گزارش‌های کلینیک یک‌جا
              می‌ماند. می‌تواند جای نرم‌افزار فعلی‌تان را بگیرد، یا تا جابه‌جایی
              اطلاعات کنار آن کار کند.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start items-stretch sm:items-center">
              <a
                href={trialUrl}
                className="gradient-primary text-white px-8 py-4 rounded-xl text-base font-bold hover:opacity-90 transition-all shadow-lg text-center"
              >
                ۱۴ روز رایگان امتحان کنید
              </a>
              <DemoRequestButton className="border-2 border-brand-300 text-brand-600 px-8 py-4 rounded-xl text-base font-bold hover:bg-brand-50 transition-all text-center cursor-pointer" />
            </div>
            <p className="mt-3 text-sm text-ink-400 text-center lg:text-right">
              بدون کارت بانکی · بدون قرارداد · راه‌اندازی در چند دقیقه
            </p>
            <p className="mt-2 text-sm text-center lg:text-right">
              <Link href="/calculator" className="font-bold text-brand-600 hover:underline">
                نیامدن بیمار ماهی چقدر برایتان خرج دارد؟ حساب کنید ←
              </Link>
            </p>
          </div>

          {heroImage ? (
            <Figure
              src={heroImage}
              alt="پیش‌نمایش داشبورد مدیلینک"
              placeholder=""
              className="aspect-[4/3] rounded-2xl border border-cream-300 shadow-xl"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          ) : (
            <DashboardMockup className="w-full h-auto rounded-2xl shadow-xl" />
          )}
        </div>
      </div>
    </section>
  );
}
