import { NextResponse, type NextRequest } from "next/server";
import { NO_STORE } from "@/app/lib/agent/auth";
import { handleLeadMessage } from "@/app/lib/agent/lead";
import { db, messagesAfter } from "@/app/lib/agent/store";

// چت سایت. شناسه‌ی جلسه یک UUID تصادفی است که مرورگر می‌سازد و فقط خودش می‌داند.
// GET پیام‌های تازه (مثلاً جواب همکار) را برمی‌گرداند؛ POST پیام مشتری را می‌گیرد و جواب ربات را می‌دهد.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// محدودیت نرم برای هر IP در هر نمونه‌ی سرور (جلوی ساختن جلسه‌های بی‌شمار).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 40;
}

function ipOf(request: NextRequest) {
  return request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(request: NextRequest) {
  let body: { sessionId?: string; text?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400, headers: NO_STORE });
  }
  const sessionId = String(body.sessionId ?? "").toLowerCase();
  const text = String(body.text ?? "").trim();
  if (!UUID.test(sessionId) || !text || text.length > 1000) {
    return NextResponse.json({ error: "bad request" }, { status: 400, headers: NO_STORE });
  }
  if (limited(ipOf(request))) {
    return NextResponse.json({ error: "too many" }, { status: 429, headers: NO_STORE });
  }
  try {
    const turn = await handleLeadMessage({ channel: "web", externalId: sessionId, text });
    const { data } = await db().from("agent_messages").select("id").eq("conversation_id", turn.conversation.id).order("id", { ascending: false }).limit(1).maybeSingle();
    return NextResponse.json({ reply: turn.reply, lastId: data?.id ?? 0 }, { headers: NO_STORE });
  } catch (e) {
    console.error("[agent] web turn failed", (e as Error).message);
    return NextResponse.json({ error: "failed" }, { status: 500, headers: NO_STORE });
  }
}

export async function GET(request: NextRequest) {
  const sessionId = (request.nextUrl.searchParams.get("sessionId") ?? "").toLowerCase();
  const after = Number(request.nextUrl.searchParams.get("after") ?? "0") || 0;
  if (!UUID.test(sessionId)) return NextResponse.json({ messages: [] }, { headers: NO_STORE });
  const { data: conv } = await db().from("agent_conversations").select("id").eq("channel", "web").eq("external_id", sessionId).maybeSingle();
  if (!conv) return NextResponse.json({ messages: [] }, { headers: NO_STORE });
  const msgs = await messagesAfter(conv.id, after);
  return NextResponse.json({ messages: msgs.map((m) => ({ id: m.id, role: m.role, content: m.content })) }, { headers: NO_STORE });
}
