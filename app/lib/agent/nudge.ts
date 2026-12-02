import "server-only";
import { chat, MODEL_FAST } from "./llm";
import { coreFacts } from "./kb";
import { sendText } from "./bot";
import { FOUNDER_PREFIX } from "./deliver";
import { addMessage, db, recentMessages, type Conversation } from "./store";

// پیگیری (معادل follow-up nudge رزا): اگر مشتری تلگرام بعد از جواب ربات ساکت مانده، حداکثر دو بار،
// با فاصله‌ی حداقل ۴۸ ساعت، در ساعت ۹ تا ۲۰ تهران یک پیام کوتاه و مفید می‌فرستد.
// چت سایت پیگیری ندارد، چون مشتری دیگر در صفحه نیست.

const MAX = 2;
const QUIET_H = 20;
const SPACING_H = 48;
const MAX_AGE_H = 24 * 7;

function tehranHour() {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tehran", hour: "numeric", hourCycle: "h23" }).format(new Date()));
}

export async function runFollowups(limit = 20, ignoreHours = false) {
  const h = tehranHour();
  if (!ignoreHours && (h < 9 || h >= 20)) return { sent: 0, skipped: "outside hours" };
  const now = Date.now();
  const { data } = await db()
    .from("agent_conversations")
    .select("id, code, channel, external_id, lead_id, status, display_name, summary, followup, last_message_at, last_customer_at")
    .eq("channel", "telegram")
    .eq("status", "bot")
    .not("external_id", "like", `${FOUNDER_PREFIX}%`)
    .lt("last_message_at", new Date(now - QUIET_H * 3600_000).toISOString())
    .gt("last_message_at", new Date(now - MAX_AGE_H * 3600_000).toISOString())
    .order("last_message_at")
    .limit(limit);

  let sent = 0;
  for (const conv of (data ?? []) as Conversation[]) {
    const f = conv.followup ?? {};
    if (f.stopped || (f.count ?? 0) >= MAX) continue;
    if (f.last_at && now - new Date(f.last_at).getTime() < SPACING_H * 3600_000) continue;
    if (conv.lead_id) {
      const { data: lead } = await db().from("leads").select("stage").eq("id", conv.lead_id).maybeSingle();
      if (lead && ["won", "lost", "junk", "trial"].includes(lead.stage)) continue;
    }
    const msgs = await recentMessages(conv.id, 6);
    if (!msgs.length || msgs[msgs.length - 1].role === "lead") continue; // نوبت ماست که جواب بدهیم، نه پیگیری.

    let text = "";
    try {
      const out = await chat(
        [
          {
            role: "system",
            content:
              "یک پیام پیگیری خیلی کوتاه (حداکثر ۲ جمله) به فارسی خودمانی برای مشتری‌ای بنویس که جواب نداده. اصرار نکن، یک نکته‌ی مفید یا یک سؤال ساده از جای گفتگو بپرس. فقط از دانش زیر. هرگز «تماس بگیرید» ننویس. فقط متن پیام را برگردان.\n\n" +
              coreFacts(),
          },
          { role: "user", content: msgs.map((m) => `${m.role === "lead" ? "مشتری" : "ما"}: ${m.content}`).join("\n") },
        ],
        { model: MODEL_FAST, temperature: 0.4, maxTokens: 1200 },
      );
      text = out.content.trim().replace(/^["«]|["»]$/g, "");
    } catch {
      continue;
    }
    if (!text) continue;
    if (await sendText(conv.external_id, text)) {
      await addMessage(conv, "bot", text);
      await db()
        .from("agent_conversations")
        .update({ followup: { ...f, count: (f.count ?? 0) + 1, last_at: new Date().toISOString() } })
        .eq("id", conv.id);
      sent++;
    }
  }
  return { sent };
}
