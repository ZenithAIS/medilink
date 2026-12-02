import Link from "next/link";
import { relatedGuides } from "@/app/lib/related-guides";

/** بخش «راهنماهای مرتبط» در صفحات محصول و خدمت. */
export default function RelatedGuides({ slug }: { slug: string }) {
  const guides = relatedGuides[slug];
  if (!guides?.length) return null;
  return (
    <section className="py-16 bg-cream-100 border-t border-cream-200">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-black text-ink-900 mb-6">راهنماهای مرتبط</h2>
        <ul className="space-y-3">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link href={`/blog/${g.slug}`} className="text-ink-700 underline underline-offset-4 hover:text-ink-900">
                {g.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
