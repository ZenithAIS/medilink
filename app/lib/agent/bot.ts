import "server-only";

// بات تلگرام مدیلینک: هم با سرنخ‌ها حرف می‌زند، هم با مؤسس (چتِ TELEGRAM_CHAT_ID).
// متن بدون parse_mode فرستاده می‌شود تا ورودی کاربر قالب یا لینک نسازد.

export function founderChatId() {
  return process.env.TELEGRAM_CHAT_ID ?? "";
}

export function isFounderChat(chatId: string | number) {
  const f = founderChatId();
  return !!f && String(chatId) === f;
}

export async function botCall(method: string, payload: object): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "bot not configured" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    return await res.json();
  } catch {
    return { ok: false, description: "network" };
  }
}

/** تلگرام پیام بالای ۴۰۹۶ کاراکتر را رد می‌کند؛ تکه‌تکه می‌فرستیم. */
export async function sendText(chatId: string | number, text: string, extra: object = {}) {
  const parts: string[] = [];
  let rest = text.trim() || "…";
  while (rest.length > 3900) {
    const cut = rest.lastIndexOf("\n", 3900);
    const at = cut > 1000 ? cut : 3900;
    parts.push(rest.slice(0, at));
    rest = rest.slice(at).trim();
  }
  parts.push(rest);
  let ok = true;
  for (const p of parts) {
    const r = await botCall("sendMessage", { chat_id: chatId, text: p, disable_web_page_preview: true, ...extra });
    ok = ok && r.ok;
  }
  return ok;
}

export async function typing(chatId: string | number) {
  await botCall("sendChatAction", { chat_id: chatId, action: "typing" });
}

export async function notifyFounder(text: string) {
  const id = founderChatId();
  if (!id) return false;
  return sendText(id, text);
}
