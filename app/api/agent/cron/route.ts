import { NextResponse, type NextRequest } from "next/server";
import { safeEqual, NO_STORE } from "@/app/lib/agent/auth";
import { founderChatId } from "@/app/lib/agent/bot";
import { sendDailyBriefing } from "@/app/lib/agent/founder";
import { runFollowups } from "@/app/lib/agent/nudge";

// روزانه از Vercel Cron: گزارش صبحگاهی برای مؤسس و پیگیری مشتری‌های ساکت تلگرام.
export const dynamic = "force-dynamic";
export const maxDuration = 120;

async function handle(request: NextRequest) {
  if (!safeEqual(request.headers.get("authorization"), process.env.CRON_SECRET ? `Bearer ${process.env.CRON_SECRET}` : undefined)) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }
  if (!process.env.DEEPSEEK_API_KEY) return NextResponse.json({ ok: false, error: "agent off" }, { headers: NO_STORE });
  const out: Record<string, unknown> = {};
  try {
    out.briefing = founderChatId() ? await sendDailyBriefing(founderChatId()) : "no founder chat";
  } catch (e) {
    out.briefing = `failed: ${(e as Error).message}`;
  }
  try {
    // فقط برای تست لوکال: ساعت ارسال را نادیده بگیر.
    const force = process.env.NODE_ENV !== "production" && request.nextUrl.searchParams.get("force") === "1";
    out.followups = await runFollowups(20, force);
  } catch (e) {
    out.followups = `failed: ${(e as Error).message}`;
  }
  return NextResponse.json({ ok: true, ...out }, { headers: NO_STORE });
}

export const GET = handle;
export const POST = handle;
