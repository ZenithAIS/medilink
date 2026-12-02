import { after, NextResponse, type NextRequest } from "next/server";
import { safeEqual, NO_STORE } from "@/app/lib/agent/auth";
import { isFounderChat, sendText, typing } from "@/app/lib/agent/bot";
import { handleFounderMessage } from "@/app/lib/agent/founder";
import { handleLeadMessage } from "@/app/lib/agent/lead";

// وب‌هوک بات تلگرام. تلگرام هدر secret_token را می‌فرستد؛ بدون آن هیچ کاری انجام نمی‌شود.
// پاسخ فوراً 200 است و کار اصلی بعد از پاسخ (after) انجام می‌شود تا تلگرام دوباره نفرستد.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Update = {
  message?: {
    text?: string;
    caption?: string;
    chat: { id: number; type: string };
    from?: { first_name?: string; last_name?: string; username?: string; is_bot?: boolean };
    reply_to_message?: { text?: string };
  };
};

export async function POST(request: NextRequest) {
  if (!safeEqual(request.headers.get("x-telegram-bot-api-secret-token"), process.env.AGENT_TELEGRAM_SECRET)) {
    return NextResponse.json({ ok: false }, { status: 401, headers: NO_STORE });
  }
  let update: Update;
  try {
    update = await request.json();
  } catch {
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }
  const msg = update.message;
  if (!msg || msg.chat.type !== "private" || msg.from?.is_bot) return NextResponse.json({ ok: true }, { headers: NO_STORE });

  const chatId = String(msg.chat.id);
  const text = (msg.text ?? msg.caption ?? "").trim();

  after(async () => {
    try {
      if (!text) {
        await sendText(chatId, "فعلاً فقط پیام متنی را می‌خوانم؛ لطفاً بنویسید 🙏");
        return;
      }
      await typing(chatId);
      if (isFounderChat(chatId)) {
        const answer = await handleFounderMessage(chatId, text, msg.reply_to_message?.text);
        await sendText(chatId, answer);
        return;
      }
      if (text === "/start") {
        // پیام خوشامد هم از مسیر عادی می‌گذرد تا گفتگو ثبت شود.
      }
      const name = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ") || msg.from?.username || null;
      const turn = await handleLeadMessage({ channel: "telegram", externalId: chatId, displayName: name, text: text === "/start" ? "سلام" : text });
      if (turn.reply) await sendText(chatId, turn.reply);
    } catch (e) {
      console.error("[agent] telegram turn failed", (e as Error).message);
      await sendText(chatId, isFounderChat(chatId) ? "⚠️ خطا در پردازش؛ دوباره امتحان کن." : "ببخشید، الان مشکلی پیش آمد. چند دقیقه‌ی دیگر دوباره بنویسید.");
    }
  });

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
