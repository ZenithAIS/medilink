import Link from "next/link";
import { packages, formatToman } from "@/app/lib/packages";
import { TRIAL_DAYS, trialUrl } from "@/app/lib/site";
import Reveal from "./Reveal";

/** خلاصه‌ی سه پلن نرم‌افزار از همان منبع صفحه‌ی تعرفه‌ها (app/lib/packages.ts). */
export default function PricingSummary() {
  const pkg = packages.find((p) => p.key === "clinic-automation");
  if (!pkg) return null;

  return (
    <section id="pricing" className="py-24 bg-cream-100 border-y border-cream-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-black text-ink-900 mb-4">
            تعرفه‌ی ماهانه
          </h2>
          <p className="text-ink-400 max-w-xl mx-auto text-base leading-relaxed">
            همه‌ی بخش‌ها در هر پلن هست؛ فرقشان تعداد پزشک و شعبه است.{" "}
            {TRIAL_DAYS.toLocaleString("fa-IR")} روز اول رایگان.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pkg.tiers.map((t, i) => (
            <Reveal
              key={t.key}
              delay={i * 90}
              className="flex flex-col rounded-2xl border border-cream-300 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold text-ink-900">{t.label}</h3>
              <p className="mt-3 text-2xl font-black gradient-text">
                {t.amountToman ? `${formatToman(t.amountToman)}` : t.priceNote}
              </p>
              <p className="text-xs text-ink-400">در ماه</p>
              {t.description && (
                <p className="mt-4 text-sm text-ink-700 leading-relaxed grow">
                  {t.description}
                </p>
              )}
            </Reveal>
          ))}
        </div>

        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href={trialUrl}
            className="gradient-primary text-white px-8 py-3 rounded-xl text-sm font-bold hover:opacity-90 transition-all text-center"
          >
            شروع {TRIAL_DAYS.toLocaleString("fa-IR")} روز رایگان
          </a>
          <Link
            href="/pricing"
            className="border-2 border-cream-300 text-ink-700 px-8 py-3 rounded-xl text-sm font-bold hover:border-brand-300 hover:text-brand-600 transition-all text-center"
          >
            جزئیات تعرفه‌ها
          </Link>
        </div>
        {pkg.note && (
          <p className="mt-4 text-center text-xs text-ink-400">{pkg.note}</p>
        )}
      </div>
    </section>
  );
}
