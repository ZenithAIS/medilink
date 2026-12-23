import Link from "next/link";
import { jsonLdScriptProps } from "@/app/lib/json-ld";
import Accordion from "./Accordion";
import Reveal from "./Reveal";
import { faqGroups } from "@/app/lib/faq";

/* سکشن صفحه‌ی خانه: پرتکرارترین پرسش‌ها؛ فهرست کامل در /faq است. */
const highlights = [
  ...faqGroups[0].items.slice(0, 2),
  ...faqGroups[1].items.slice(3, 4),
  ...faqGroups[2].items.slice(0, 1),
  ...faqGroups[2].items.slice(3, 4),
  ...faqGroups[3].items.slice(0, 1),
];

export default function Faq() {
  return (
    <section id="faq" className="py-24 bg-white">
      <script
        {...jsonLdScriptProps({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "@id": "https://medilinkapp.online#faq",
            mainEntity: highlights.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: { "@type": "Answer", text: item.a },
            })),
          })}
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-black text-ink-900 mb-4">
            سوالات متداول
          </h2>
        </div>

        <Reveal>
          <Accordion items={highlights} />
        </Reveal>

        <p className="text-center mt-8">
          <Link
            href="/faq"
            className="text-brand-600 font-bold text-sm hover:underline"
          >
            مشاهده‌ی همه‌ی سوالات
          </Link>
        </p>
      </div>
    </section>
  );
}
