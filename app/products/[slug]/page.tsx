import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Accordion from "@/app/components/Accordion";
import Figure from "@/app/components/Figure";
import FlowDiagram from "@/app/components/FlowDiagram";
import ProductMockup from "@/app/components/ProductMockup";
import FinalCta from "@/app/components/FinalCta";
import RelatedGuides from "@/app/components/RelatedGuides";
import Reveal from "@/app/components/Reveal";
import { products, getProduct } from "@/app/lib/products";
import { checkoutHrefForSlug } from "@/app/lib/packages";
import { buyLabel } from "@/app/lib/zarinpal";
import { jsonLdScriptProps } from "@/app/lib/json-ld";
import { siteUrl } from "@/app/lib/site";
import { softwareOffer } from "@/app/lib/software-schema";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};

  const title = `${product.seoTitle ?? product.title} | مدیلینک`;
  const description = product.seoDescription ?? product.description;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `/products/${product.slug}`,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const { title, tagline, description, Icon, features, benefits, useCase, faqs } =
    product;

  const url = `${siteUrl}/products/${product.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${url}#software`,
        name: product.h1 ?? title,
        description: product.seoDescription ?? description,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        inLanguage: "fa-IR",
        url,
        publisher: { "@id": `${siteUrl}#organization` },
        offers: softwareOffer,
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <main>
      <script {...jsonLdScriptProps(schema)} />
      {/* Hero محصول */}
      <section className="relative overflow-hidden pt-32 pb-16 bg-cream-100 border-b border-cream-200">
        <div className="absolute top-0 left-0 w-72 h-72 bg-violet-50 rounded-full mix-blend-multiply filter blur-3xl opacity-40"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="مسیر صفحه" className="text-sm text-ink-400 mb-6">
            <Link href="/products" className="hover:text-brand-600">
              محصولات
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-700">{title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="w-12 h-12 rounded-xl bg-white border border-cream-300 text-brand-600 flex items-center justify-center mb-4">
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-sm font-medium text-brand-600">
                {tagline}
              </span>
              <h1 className="text-4xl md:text-6xl font-black text-ink-900 mt-2 mb-4 leading-tight">
                {product.h1 ?? title}
              </h1>
              <p className="text-lg text-ink-700 leading-relaxed mb-8">
                {description}
              </p>
              {product.soonNote && (
                <p className="-mt-4 mb-8 rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm leading-relaxed text-ink-700">
                  <span className="ml-2 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-violet-500">
                    به‌زودی
                  </span>
                  {product.soonNote}
                </p>
              )}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href="/contact"
                  className="gradient-primary text-white px-8 py-4 rounded-xl text-base font-bold hover:opacity-90 transition-all shadow-lg text-center"
                >
                  درخواست دمو رایگان
                </Link>
                <Link
                  href={checkoutHrefForSlug(product.slug)}
                  className="border-2 border-cream-300 text-ink-700 px-8 py-4 rounded-xl text-base font-bold hover:border-brand-300 hover:text-brand-600 transition-all text-center"
                >
                  {buyLabel()}
                </Link>
              </div>
            </div>

            {product.image ? (
              <Figure
                src={product.image}
                alt={`اسکرین‌شات ${title}`}
                placeholder=""
                className="aspect-[9/16] w-full max-w-sm mx-auto rounded-2xl border border-cream-300 shadow-xl"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            ) : (
              <ProductMockup
                slug={product.slug}
                className="w-full h-auto rounded-2xl shadow-xl"
              />
            )}
          </div>
        </div>
      </section>

      {/* قابلیت‌ها */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black text-ink-900 mb-12 text-center">
            قابلیت‌ها
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <Reveal
                as="li"
                key={feature}
                delay={i * 60}
                className="flex items-start gap-3 bg-cream-100 rounded-xl p-5"
              >
                <span
                  aria-hidden
                  className="mt-1 w-5 h-5 shrink-0 rounded-full gradient-primary"
                ></span>
                <span className="text-sm text-ink-700 leading-relaxed">
                  {feature}
                </span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>


      {/* راهنمای مفصل */}
      {product.guide && product.guide.length > 0 && (
        <section className="py-20 bg-cream-100 border-t border-cream-200">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 leading-loose">
            {product.guide.map((g) => (
              <div key={g.h2} className="mb-10">
                <h2 className="text-3xl font-black text-ink-900 mb-4">{g.h2}</h2>
                {g.paras?.map((t) => (
                  <p key={t} className="text-ink-700 mb-4">{t}</p>
                ))}
                {g.bullets && (
                  <ul className="list-disc pr-6 space-y-2 text-ink-700">
                    {g.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {product.compare && (
              <div className="overflow-x-auto">
                <h2 className="text-3xl font-black text-ink-900 mb-4">{product.compare.caption}</h2>
                <table className="w-full text-sm border border-cream-300 bg-white rounded-xl">
                  <thead>
                    <tr>
                      {product.compare.headers.map((h) => (
                        <th key={h} className="p-3 border border-cream-300 text-right bg-cream-200">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {product.compare.rows.map((r) => (
                      <tr key={r[0]}>
                        {r.map((c, i) => (
                          <td key={i} className="p-3 border border-cream-300 text-ink-700">{c}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="mt-10 text-center">
              <Link href="/contact" className="gradient-primary text-white px-8 py-4 rounded-xl text-base font-bold inline-block">
                درخواست دمو رایگان {product.h1 ?? title}
              </Link>
            </div>
          </div>
        </section>
      )}
      {/* مزایا و نمونه استفاده */}
      <section className="py-24 bg-cream-100 border-y border-cream-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-black text-ink-900 mb-8">
                نتیجه برای کلینیک شما
              </h2>
              <dl className="grid grid-cols-2 gap-6">
                {benefits.map((benefit, i) => (
                  <Reveal
                    key={benefit.label}
                    delay={i * 100}
                    className="bg-white rounded-2xl border border-cream-300 p-6 text-center"
                  >
                    <dd className="text-3xl font-black gradient-text">
                      {benefit.value}
                    </dd>
                    <dt className="text-sm text-ink-400 mt-1">
                      {benefit.label}
                    </dt>
                  </Reveal>
                ))}
              </dl>
            </div>

            <Reveal
              delay={150}
              className="lg:col-span-3 bg-white rounded-2xl border border-cream-300 p-8"
            >
              <span className="text-xs font-medium text-brand-600">
                نمونه‌ی استفاده
              </span>
              <h3 className="text-xl font-black text-ink-900 mt-2 mb-3">
                {useCase.title}
              </h3>
              <p className="text-ink-700 text-sm leading-relaxed mb-6">
                {useCase.body}
              </p>
              <FlowDiagram flow={product.flow} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* سوالات متداول محصول */}
      <section className="py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black text-ink-900 mb-10 text-center">
            سوالات متداول {title}
          </h2>
          <Accordion items={faqs} />
        </div>
      </section>

      <RelatedGuides slug={product.slug} />

      <FinalCta />
    </main>
  );
}
