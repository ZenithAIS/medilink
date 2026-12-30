export const POSTS_PER_PAGE = 13; // یک مقاله‌ی شاخص + ۱۲ کارت

export const blogPageHref = (n: number) => (n <= 1 ? "/blog" : `/blog/page/${n}`);

export function pageSlice<T>(posts: T[], page: number) {
  const pageCount = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  return { pageCount, items: posts.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE) };
}
