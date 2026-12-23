import { IconPhoneMissed, IconClock, IconUserMinus } from "./Icons";
import Reveal from "./Reveal";

const items: {
  Icon: typeof IconClock;
  problem: string;
  solution: string;
  soon?: string;
}[] = [
  {
    Icon: IconPhoneMissed,
    problem: "تماس‌های بی‌پاسخ",
    solution:
      "بیمار ۲۴ ساعته آنلاین نوبت می‌گیرد و درخواستش در صف منشی می‌نشیند تا با یک کلیک تأیید کند.",
    soon: "دستیار هوش مصنوعی که به پیام بیمار جواب بدهد: به‌زودی",
  },
  {
    Icon: IconClock,
    problem: "کار تکراری منشی",
    solution: "نوبت، پرونده و صندوق در یک پنل؛ دیگر لازم نیست چند دفتر را ورق بزنید.",
    soon: "یادآوری پیامکی خودکار: به‌زودی (در حال راه‌اندازی با sms.ir)",
  },
  {
    Icon: IconUserMinus,
    problem: "بیمارانی که برنمی‌گردند",
    solution: "دوره‌های درمان و جلسه‌های باقی‌مانده‌ی هر بیمار در پرونده‌اش پیداست، پس می‌دانید چه کسی را باید خبر کنید.",
  },
];

export default function ProblemSolution() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black text-ink-900 mb-4">
            سه گرفتاری همیشگی کلینیک
            <br />
            <span className="gradient-text">و کاری که مدیلینک امروز برایش می‌کند</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {items.map(({ Icon, problem, solution, soon }, i) => (
            <Reveal
              key={problem}
              delay={i * 100}
              className="group text-center md:text-right"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4 mx-auto md:mx-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-2">{problem}</h3>
              <p className="text-ink-400 text-sm leading-relaxed">{solution}</p>
              {soon && (
                <p className="mt-2 inline-block rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-500">
                  {soon}
                </p>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
