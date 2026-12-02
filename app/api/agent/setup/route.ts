import { NextResponse, type NextRequest } from "next/server";
import { safeEqual, NO_STORE } from "@/app/lib/agent/auth";
import { botCall } from "@/app/lib/agent/bot";
import { siteUrl } from "@/app/lib/site";

// راه‌اندازی بات: ثبت وب‌هوک و دیدن وضعیت، بدون نشان دادن توکن. فقط با هدر x-agent-admin.
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!safeEqual(request.headers.get("x-agent-admin"), process.env.AGENT_ADMIN_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }
  const op = request.nextUrl.searchParams.get("op") ?? "info";
  if (op === "webhook") {
    const secret = process.env.AGENT_TELEGRAM_SECRET;
    if (!secret) return NextResponse.json({ ok: false, error: "AGENT_TELEGRAM_SECRET missing" }, { headers: NO_STORE });
    const r = await botCall("setWebhook", {
      url: `${siteUrl}/api/agent/telegram`,
      secret_token: secret,
      allowed_updates: ["message"],
      drop_pending_updates: false,
    });
    await botCall("setMyCommands", { commands: [{ command: "start", description: "شروع گفتگو" }] });
    return NextResponse.json({ ok: r.ok, description: r.description }, { headers: NO_STORE });
  }
  const me = await botCall("getMe", {});
  const hook = await botCall("getWebhookInfo", {});
  const h = (hook.result ?? {}) as { url?: string; pending_update_count?: number; last_error_message?: string };
  const m = (me.result ?? {}) as { username?: string; first_name?: string };
  return NextResponse.json(
    { ok: me.ok, bot: m.username, name: m.first_name, webhook: h.url ? new URL(h.url).pathname : null, pending: h.pending_update_count, last_error: h.last_error_message ?? null },
    { headers: NO_STORE },
  );
}
