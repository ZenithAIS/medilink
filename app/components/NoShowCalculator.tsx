"use client";
import { useState } from "react";

const fa = (n: number) => Math.round(n).toLocaleString("fa-IR");
/** ورودی فارسی/عربی/انگلیسی به عدد؛ مقدار نامعتبر صفر است. */
const parse = (s: string) =>
  Number(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.]/g, "")) || 0;

/** ماشین‌حسابِ هزینه‌ی نوبت‌های خالی؛ همه‌ی محاسبه در مرورگر است و چیزی ارسال نمی‌شود. */
export default function NoShowCalculator() {
  const [v, setV] = useState({ total: "۴۰۰", missed: "۶۰", fee: "", refill: "۲۰" });
  const total = parse(v.total);
  const missed = Math.min(parse(v.missed), total);
  const empty = missed * (1 - Math.min(parse(v.refill), 100) / 100);
  const fee = parse(v.fee);
  const field = (key: keyof typeof v, label: string, hint?: string) => (
    <label className="block text-sm font-bold text-ink-900">
      {label}
      <input
        inputMode="numeric"
        value={v[key]}
        placeholder={hint}
        onChange={(e) => setV({ ...v, [key]: e.target.value })}
        className="mt-2 w-full rounded-xl border border-cream-300 bg-white px-4 py-3 text-base font-normal text-ink-900"
      />
    </label>
  );
  return (
    <section id="no-show-calculator" aria-label="ماشین‌حساب عدم‌حضور بیمار" className="rounded-2xl border border-brand-100 bg-brand-50 p-5">
      <p className="mb-4 text-lg font-black text-ink-900">ماشین‌حساب نوبت‌های خالی کلینیک</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("total", "تعداد نوبت در ماه")}
        {field("missed", "چند بیمار بدون خبر نیامدند؟")}
        {field("refill", "چند درصد جای خالی دوباره پر شد؟")}
        {field("fee", "میانگین درآمد هر نوبت (تومان)", "عدد کلینیک خودتان")}
      </div>
      <div aria-live="polite" className="mt-4 space-y-1 rounded-xl bg-white p-4 leading-loose text-ink-700">
        <p>
          نرخ عدم‌حضور: <strong className="text-ink-900">{total ? fa((missed / total) * 100) : "۰"}٪</strong>
        </p>
        <p>
          نوبت خالی مانده در ماه: <strong className="text-ink-900">{fa(empty)}</strong>
        </p>
        {fee > 0 ? (
          <p>
            درآمد از دست رفته: <strong className="text-ink-900">{fa(empty * fee)} تومان در ماه</strong>
          </p>
        ) : (
          <p className="text-sm">برای دیدن درآمد از دست رفته، میانگین درآمد هر نوبت را وارد کنید.</p>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-700">عددهای اولیه مثال‌اند. اطلاعاتی که وارد می‌کنید جایی ذخیره نمی‌شود.</p>
    </section>
  );
}
