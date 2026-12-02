import "server-only";
import { createAppDbServiceClient } from "@/app/lib/app-db/server";

export type Channel = "web" | "telegram" | "instagram";
export type Stage = "new" | "qualifying" | "interested" | "demo" | "trial" | "won" | "lost" | "junk";
export const STAGES: Stage[] = ["new", "qualifying", "interested", "demo", "trial", "won", "lost", "junk"];
export const STAGE_FA: Record<Stage, string> = {
  new: "جدید",
  qualifying: "در حال آشنایی",
  interested: "علاقه‌مند",
  demo: "درخواست دمو",
  trial: "دوره‌ی آزمایشی",
  won: "مشتری شد",
  lost: "از دست رفت",
  junk: "نامرتبط",
};
// ربات فقط جلو می‌برد؛ won/lost/junk را فقط مؤسس می‌زند.
const BOT_ORDER: Stage[] = ["new", "qualifying", "interested", "demo", "trial"];

export type Conversation = {
  id: string;
  code: number;
  channel: Channel;
  external_id: string;
  lead_id: string | null;
  status: "bot" | "human" | "closed";
  display_name: string | null;
  summary: string | null;
  followup: { count?: number; last_at?: string; stopped?: boolean };
  last_message_at: string;
  last_customer_at: string | null;
};

export type Lead = {
  id: string;
  code: number;
  name: string | null;
  clinic_type: string | null;
  phone: string | null;
  city: string | null;
  message: string | null;
  source: string;
  stage: Stage;
  score: "cold" | "warm" | "hot" | null;
  facts: Record<string, string>;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Msg = { id: number; role: "lead" | "bot" | "team"; content: string; created_at: string };

export const db = () => createAppDbServiceClient();

const CONV_COLS = "id, code, channel, external_id, lead_id, status, display_name, summary, followup, last_message_at, last_customer_at";
export const LEAD_COLS = "id, code, name, clinic_type, phone, city, message, source, stage, score, facts, notes, created_at, updated_at";

export async function getOrCreateConversation(channel: Channel, externalId: string, displayName?: string | null): Promise<Conversation> {
  const sb = db();
  const found = await sb.from("agent_conversations").select(CONV_COLS).eq("channel", channel).eq("external_id", externalId).maybeSingle();
  if (found.data) return found.data as Conversation;
  const ins = await sb
    .from("agent_conversations")
    .insert({ channel, external_id: externalId, display_name: displayName?.slice(0, 120) || null })
    .select(CONV_COLS)
    .single();
  if (ins.data) return ins.data as Conversation;
  // رقابت دو درخواست هم‌زمان: دوباره بخوان.
  const again = await sb.from("agent_conversations").select(CONV_COLS).eq("channel", channel).eq("external_id", externalId).single();
  if (again.error) throw new Error("conversation unavailable");
  return again.data as Conversation;
}

export async function getConversationByCode(code: number): Promise<Conversation | null> {
  const { data } = await db().from("agent_conversations").select(CONV_COLS).eq("code", code).maybeSingle();
  return (data as Conversation) ?? null;
}

export async function addMessage(conv: Conversation, role: Msg["role"], content: string) {
  const sb = db();
  const now = new Date().toISOString();
  await sb.from("agent_messages").insert({ conversation_id: conv.id, role, content: content.slice(0, 4000) });
  const patch: Record<string, unknown> = { last_message_at: now };
  if (role === "lead") {
    patch.last_customer_at = now;
    // پاسخ مشتری شمارنده‌ی پیگیری را صفر می‌کند.
    patch.followup = { ...conv.followup, count: 0 };
  }
  await sb.from("agent_conversations").update(patch).eq("id", conv.id);
}

export async function recentMessages(conversationId: string, limit = 14): Promise<Msg[]> {
  const { data } = await db()
    .from("agent_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Msg[]).reverse();
}

export async function messagesAfter(conversationId: string, afterId: number): Promise<Msg[]> {
  const { data } = await db()
    .from("agent_messages")
    .select("id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .gt("id", afterId)
    .order("id")
    .limit(50);
  return (data ?? []) as Msg[];
}

export async function countRecentLeadMessages(conversationId: string, minutes: number) {
  const since = new Date(Date.now() - minutes * 60_000).toISOString();
  const { count } = await db()
    .from("agent_messages")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", conversationId)
    .eq("role", "lead")
    .gte("created_at", since);
  return count ?? 0;
}

export async function getLead(id: string): Promise<Lead | null> {
  const { data } = await db().from("leads").select(LEAD_COLS).eq("id", id).maybeSingle();
  return (data as Lead) ?? null;
}

export async function getLeadByCode(code: number): Promise<Lead | null> {
  const { data } = await db().from("leads").select(LEAD_COLS).eq("code", code).maybeSingle();
  return (data as Lead) ?? null;
}

export function nextStage(current: Stage, suggested: Stage | null | undefined): Stage {
  if (!suggested || !BOT_ORDER.includes(suggested) || !BOT_ORDER.includes(current)) return current;
  return BOT_ORDER.indexOf(suggested) > BOT_ORDER.indexOf(current) ? suggested : current;
}

/** سرنخِ گفتگو را می‌سازد یا به‌روز می‌کند؛ فقط فیلدهای تازه و معتبر نوشته می‌شوند. */
export async function upsertLeadFromChat(
  conv: Conversation,
  patch: { name?: string; clinic_type?: string; phone?: string; city?: string; facts?: Record<string, string>; stage?: Stage; score?: Lead["score"] },
): Promise<{ lead: Lead; created: boolean; stageChanged: boolean }> {
  const sb = db();
  const existing = conv.lead_id ? await getLead(conv.lead_id) : null;
  const now = new Date().toISOString();
  if (!existing) {
    const { data, error } = await sb
      .from("leads")
      .insert({
        name: patch.name ?? null,
        clinic_type: patch.clinic_type ?? null,
        phone: patch.phone ?? null,
        city: patch.city ?? null,
        facts: patch.facts ?? {},
        stage: patch.stage ?? "qualifying",
        score: patch.score ?? null,
        source: conv.channel === "web" ? "web_chat" : conv.channel,
      })
      .select(LEAD_COLS)
      .single();
    if (error || !data) throw new Error("lead insert failed");
    await sb.from("agent_conversations").update({ lead_id: data.id }).eq("id", conv.id);
    conv.lead_id = data.id;
    return { lead: data as Lead, created: true, stageChanged: true };
  }
  const stage = nextStage(existing.stage, patch.stage);
  const upd: Record<string, unknown> = { updated_at: now, stage, facts: { ...existing.facts, ...(patch.facts ?? {}) } };
  if (patch.name && !existing.name) upd.name = patch.name;
  if (patch.clinic_type && !existing.clinic_type) upd.clinic_type = patch.clinic_type;
  if (patch.phone && !existing.phone) upd.phone = patch.phone;
  if (patch.city && !existing.city) upd.city = patch.city;
  if (patch.score) upd.score = patch.score;
  const { data } = await sb.from("leads").update(upd).eq("id", existing.id).select(LEAD_COLS).single();
  return { lead: (data as Lead) ?? existing, created: false, stageChanged: stage !== existing.stage };
}

export async function activeInstructions(scope: "lead" | "founder") {
  const { data } = await db()
    .from("agent_instructions")
    .select("id, summary, applies_to")
    .eq("active", true)
    .in("applies_to", [scope, "all"])
    .order("id", { ascending: false })
    .limit(12);
  return (data ?? []) as { id: number; summary: string; applies_to: string }[];
}
