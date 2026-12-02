import "server-only";
import { sendText } from "./bot";
import type { Conversation } from "./store";

/** پیام همکار را در کانال خودِ مشتری می‌رساند. چت سایت پیام را از دیتابیس می‌خواند (polling). */
export async function deliverToLead(conv: Conversation, text: string): Promise<boolean> {
  if (conv.channel === "telegram") return sendText(conv.external_id, text);
  if (conv.channel === "web") return true;
  return false; // اینستاگرام هنوز وصل نیست.
}

export const FOUNDER_PREFIX = "founder-";
