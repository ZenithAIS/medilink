import type { Metadata } from "next";
import BlogList from "@/app/components/BlogList";
import { getPublishedPosts } from "@/app/lib/blog";

export const metadata: Metadata = {
  title: "بلاگ و منابع | مدیلینک",
  description:
    "مقالاتی درباره‌ی مدیریت کلینیک، هوش مصنوعی در حوزه‌ی سلامت، تحلیل داده و حریم خصوصی داده‌ی بیمار.",
  alternates: { canonical: "/blog" },
};

// مقاله‌ها از پنل ادمین منتشر می‌شوند؛ انتشار خودش صفحه را تازه می‌کند (revalidatePath)،
// این عدد فقط پشتیبان است.
export const revalidate = 300;

export default async function BlogPage() {
  return <BlogList posts={await getPublishedPosts()} page={1} />;
}
