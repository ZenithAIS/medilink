import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogList from "@/app/components/BlogList";
import { getPublishedPosts } from "@/app/lib/blog";
import { blogPageHref, pageSlice } from "@/app/lib/blog-pages";

type Props = { params: Promise<{ page: string }> };

export const revalidate = 300;

export function generateStaticParams() {
  return [{ page: "2" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).page);
  if (!Number.isInteger(n) || n < 2) return {};
  return {
    title: `بلاگ و منابع، صفحه‌ی ${n.toLocaleString("fa-IR")} | مدیلینک`,
    description: "مقاله‌های مدیلینک درباره‌ی مدیریت مطب و کلینیک، نوبت‌دهی و پرونده‌ی بیمار.",
    alternates: { canonical: blogPageHref(n) },
  };
}

export default async function BlogArchivePage({ params }: Props) {
  const { page } = await params;
  const n = Number(page);
  if (!/^[1-9]\d*$/.test(page) || n < 2) notFound();
  const posts = await getPublishedPosts();
  if (n > pageSlice(posts, 1).pageCount) notFound();
  return <BlogList posts={posts} page={n} />;
}
