import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

// تازه‌سازیِ درخواستی (on-demand) بلاگ و sitemap پس از انتشار. با هدر `Authorization: Bearer <CRON_SECRET>` صدا زده می‌شود:
// Vercel Cron (vercel.json) همین هدر را خودش می‌فرستد و مرحله‌ی انتشار هم می‌تواند با POST همین را بزند.
// تا CRON_SECRET تنظیم نشده باشد، route غیرفعال است.
export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function handle(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false }, { status: 401, headers: HEADERS });
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/blog");
  revalidatePath("/blog/page/[page]", "page");
  revalidatePath("/blog/[slug]", "page");
  revalidatePath("/");
  return NextResponse.json({ ok: true, revalidated: ["/sitemap.xml", "/blog", "/blog/[slug]", "/"] }, { headers: HEADERS });
}

export const GET = handle;
export const POST = handle;
