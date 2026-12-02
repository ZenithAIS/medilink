import "server-only";
import { CLINIC_TYPES } from "@/app/lib/clinic-types";
import { contact, trialUrl, TRIAL_DAYS } from "@/app/lib/site";
import { chat, parseJson, MODEL_FAST, MODEL_SMART } from "./llm";
import { coreFacts, searchKb } from "./kb";
import { notifyFounder } from "./bot";
import {
  activeInstructions,
  addMessage,
  countRecentLeadMessages,
  db,
  getLead,
  getOrCreateConversation,
  recentMessages,
  STAGE_FA,
  STAGES,
  upsertLeadFromChat,
  type Channel,
  type Conversation,
  type Lead,
  type Stage,
} from "./store";

// ایجنتِ سرنخ (معادل Lead Nurture رزا): جواب از روی دانش، آشنایی قدم‌به‌قدم با کلینیک، ثبت سرنخ،
// جلو بردن مرحله، و سپردن به مؤسس هر جا لازم است. تصمیم‌های حساس (تلفن، مرحله، اعلان) در کد است، نه در مدل.

const CHANNEL_FA: Record<Channel, string> = { web: "چت سایت", telegram: "تلگرام", instagram: "اینستاگرام" };

const faDigits = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** موبایل ایران را از متن درمی‌آورد: 09xxxxxxxxx، +989…، 00989… */
export function extractPhone(text: string): string | null {
  const t = faDigits(text).replace(/[\s\-()]/g, "");
  const m = t.match(/(?:\+98|0098|98|0)?(9\d{9})(?!\d)/);
  return m ? `0${m[1]}` : null;
}

const STOP_RE = /^(stop|لغو|دیگه پیام نده|پیام نده|مزاحم نشید|نمی\s?خوام)\b/i;

type Brain = {
  reply: string;
  facts?: {
    name?: string;
    clinic_type?: string;
    city?: string;
    doctors_count?: string;
    current_tool?: string;
    pain?: string;
    preferred_time?: string;
    interest?: string;
  };
  stage?: Stage;
  score?: "cold" | "warm" | "hot";
  handoff?: { needed?: boolean; reason?: string };
  summary?: string;
};

const PROMISE_RE = /(همکار(ا|ان)?م|تیم(مون)?|بررسی (می|می‌)?کن|اطلاع می‌?د|خبر می‌?د|پیگیری می‌?کن)/;
const CALL_RE = /(تماس بگیرید|زنگ بزنید|با ما تماس|تماس تلفنی بگیرید)/g;

function buildSystemPrompt(opts: {
  channel: Channel;
  lead: Lead | null;
  conv: Conversation;
  kb: { title: string; body: string }[];
  rules: string[];
  underway: boolean;
}) {
  const known = opts.lead
    ? JSON.stringify({ name: opts.lead.name, clinic_type: opts.lead.clinic_type, city: opts.lead.city, phone: opts.lead.phone ? "ثبت شده" : null, stage: opts.lead.stage, ...opts.lead.facts })
    : "{}";
  return [
    `تو دستیار فروش «مدیلینک» هستی و در ${CHANNEL_FA[opts.channel]} با صاحب یا منشی یک مطب یا کلینیک حرف می‌زنی.`,
    "فارسیِ خودمانی و محترمانه‌ی ایرانی بنویس، مثل یک کارشناس فروش واقعی؛ نه ترجمه‌ای، نه شعاری، نه رسمیِ اداری. ایموجی حداکثر یکی.",
    "کوتاه بنویس: معمولاً ۱ تا ۳ جمله. اول جواب سؤال را بده، بعد اگر لازم بود فقط یک سؤال بپرس.",
    opts.underway ? "گفتگو از قبل شروع شده: دوباره سلام نکن و خودت را معرفی نکن." : "این اولین پیام است: کوتاه سلام کن.",
    "",
    "قانون‌های قطعی:",
    "- فقط از «دانش» زیر حرف بزن. چیزی که آنجا نیست (قیمت، امکان، زمان، تخفیف، قول) را از خودت نساز؛ بگو از همکارت می‌پرسی و handoff بزن.",
    "- قیمت را فقط عیناً از دانش بگو. تخفیف یا قیمت ویژه قول نده.",
    `- برای شروع، ثبت‌نام و ${TRIAL_DAYS} روز استفاده‌ی رایگان را پیشنهاد بده: ${trialUrl}`,
    `- هرگز نگو «تماس بگیرید» یا «زنگ بزنید». تیم تلفنی جواب نمی‌دهد؛ برای دمو یا هماهنگی، شماره‌ی موبایل مشتری را بگیر تا همکار در واتساپ پیام بدهد، یا خودش در واتساپ ${contact.phone} پیام بدهد.`,
    "- اطلاعاتی که قبلاً داده (در «مشخصات معلوم») را دوباره نپرس.",
    "- درباره‌ی بیماری، دارو یا درمان نظر پزشکی نده.",
    "- اگر حرف بی‌ربط، توهین یا تبلیغ بود، کوتاه و مؤدب جواب بده و stage را junk نگذار مگر کاملاً بی‌ربط باشد.",
    "",
    "هدف گفتگو (یکی‌یکی و طبیعی، نه بازجویی): نوع کلینیک، شهر، تعداد پزشک، مشکل اصلی امروزشان (مثلاً نیامدن بیمار، شلوغی تلفن، دفتر کاغذی)، و در نهایت نام و موبایل برای دمو یا ثبت‌نام برای دوره‌ی رایگان.",
    "اگر خواست دمو ببیند: نام، موبایل و زمان مناسبش را بگیر و بگو همکار برای هماهنگی در واتساپ پیام می‌دهد. نگو دمو «رزرو شد».",
    "",
    `مراحل مجاز stage: ${STAGES.filter((s) => !["won", "lost"].includes(s)).join(", ")} — new: فقط سلام؛ qualifying: در حال آشنایی؛ interested: علاقه‌ی روشن به محصول؛ demo: دمو خواسته؛ trial: گفته ثبت‌نام می‌کند یا کرده؛ junk: کاملاً بی‌ربط.`,
    "score: cold / warm / hot بر اساس آمادگی خرید.",
    opts.rules.length ? `\nدستورهای مؤسس (حتماً رعایت کن):\n${opts.rules.map((r) => `- ${r}`).join("\n")}` : "",
    `\nمشخصات معلوم:\n${known}`,
    opts.conv.summary ? `\nخلاصه‌ی گفتگوی قبلی:\n${opts.conv.summary}` : "",
    `\nدانش پایه:\n${coreFacts()}`,
    opts.kb.length ? `\nدانش مرتبط:\n${opts.kb.map((d) => `## ${d.title}\n${d.body}`).join("\n\n")}` : "",
    "",
    "خروجی فقط JSON با این کلیدها:",
    '{"reply": "متن پیام به مشتری", "facts": {"name": "", "clinic_type": "", "city": "", "doctors_count": "", "current_tool": "", "pain": "", "preferred_time": "", "interest": ""}, "stage": "...", "score": "...", "handoff": {"needed": false, "reason": ""}, "summary": "خلاصه‌ی کل گفتگو تا الان در ۲ تا ۴ جمله برای مؤسس"}',
    `clinic_type فقط یکی از: ${CLINIC_TYPES.join("، ")}. فقط فیلدهایی را پر کن که مشتری واقعاً گفته.`,
    "handoff.needed=true وقتی: مشتری خواست با آدم حرف بزند، سؤالی داشت که در دانش نیست، قول بررسی دادی، دمو خواست، یا ناراضی است.",
  ]
    .filter((x) => x !== "")
    .join("\n");
}

function cleanReply(text: string) {
  return text.replace(CALL_RE, "در واتساپ پیام بدهید").replace(/مدی[\u200c ]?لینک/g, "مدیلینک").trim().slice(0, 1500);
}

export type LeadTurn = { reply: string | null; conversation: Conversation };

export async function handleLeadMessage(input: { channel: Channel; externalId: string; displayName?: string | null; text: string }): Promise<LeadTurn> {
  const text = input.text.trim().slice(0, 1500);
  const conv = await getOrCreateConversation(input.channel, input.externalId, input.displayName);

  if ((await countRecentLeadMessages(conv.id, 10)) >= 25) {
    return { reply: "پیام‌ها زیاد شد؛ چند دقیقه‌ی دیگر دوباره بنویسید 🙏", conversation: conv };
  }

  await addMessage(conv, "lead", text);

  if (STOP_RE.test(text)) {
    await db().from("agent_conversations").update({ followup: { ...conv.followup, stopped: true } }).eq("id", conv.id);
  }

  // مؤسس گفتگو را دست گرفته: ربات ساکت است و پیام را به او می‌رساند.
  if (conv.status === "human") {
    await notifyFounder(`💬 #C${conv.code} (${CHANNEL_FA[conv.channel]})${conv.display_name ? ` · ${conv.display_name}` : ""}\n${text}\n\nبرای جواب، روی همین پیام Reply کن.`);
    return { reply: null, conversation: conv };
  }

  const lead = conv.lead_id ? await getLead(conv.lead_id) : null;
  const history = await recentMessages(conv.id, 14);
  const kb = await searchKb(history.filter((m) => m.role === "lead").slice(-2).map((m) => m.content).join(" "));
  const rules = (await activeInstructions("lead")).map((r) => r.summary);
  const underway = history.length > 1;

  const transcript = history
    .map((m) => `${m.role === "lead" ? "مشتری" : m.role === "team" ? "همکار" : "دستیار"}: ${m.content}`)
    .join("\n");

  const complex = text.length > 220 || (text.match(/[؟?]/g)?.length ?? 0) > 1 || history.length > 10;
  let brain: Brain | null = null;
  try {
    const out = await chat(
      [
        { role: "system", content: buildSystemPrompt({ channel: input.channel, lead, conv, kb, rules, underway }) },
        { role: "user", content: `گفتگو تا اینجا:\n${transcript}\n\nبه آخرین پیام مشتری جواب بده و JSON را برگردان.` },
      ],
      { model: complex ? MODEL_SMART : MODEL_FAST, json: true, temperature: 0.3, maxTokens: 3000 },
    );
    brain = parseJson<Brain>(out.content);
  } catch (e) {
    console.error("[agent] lead llm failed", (e as Error).message);
  }

  if (!brain?.reply) {
    const reply = "الان نمی‌توانم کامل جواب بدهم؛ همکارم پیامتان را دید و به‌زودی جواب می‌دهد.";
    await addMessage(conv, "bot", reply);
    await notifyFounder(`⚠️ #C${conv.code} ربات نتوانست جواب بدهد (${CHANNEL_FA[conv.channel]}).\nپیام: ${text}\n\nبرای جواب، روی همین پیام Reply کن.`);
    return { reply, conversation: conv };
  }

  const reply = cleanReply(brain.reply);
  const handoff = !!brain.handoff?.needed || (PROMISE_RE.test(reply) && /(می‌?پرسم|بررسی|اطلاع)/.test(reply));

  // سرنخ فقط وقتی ساخته می‌شود که چیز به‌دردبخوری گفته شده باشد.
  const phone = extractPhone(text);
  const f = brain.facts ?? {};
  const facts: Record<string, string> = {};
  for (const k of ["doctors_count", "current_tool", "pain", "preferred_time", "interest"] as const) {
    const v = f[k]?.trim();
    if (v) facts[k] = v.slice(0, 300);
  }
  const clinicType = CLINIC_TYPES.find((c) => c === f.clinic_type?.trim());
  if (f.clinic_type && !clinicType) facts.clinic_kind = f.clinic_type.slice(0, 100);
  const stage = brain.stage && STAGES.includes(brain.stage) ? brain.stage : undefined;
  const meaningful = !!(phone || f.name || clinicType || Object.keys(facts).length || (stage && stage !== "new"));

  let leadAfter = lead;
  let created = false;
  let stageChanged = false;
  if (meaningful && stage !== "junk") {
    try {
      const r = await upsertLeadFromChat(conv, {
        name: f.name?.trim().slice(0, 100) || undefined,
        clinic_type: clinicType,
        phone: phone ?? undefined,
        city: f.city?.trim().slice(0, 60) || undefined,
        facts,
        stage: stage === "new" ? "qualifying" : stage,
        score: brain.score && ["cold", "warm", "hot"].includes(brain.score) ? brain.score : undefined,
      });
      leadAfter = r.lead;
      created = r.created;
      stageChanged = r.stageChanged;
    } catch (e) {
      console.error("[agent] lead upsert failed", (e as Error).message);
    }
  }

  await addMessage(conv, "bot", reply);
  if (brain.summary) await db().from("agent_conversations").update({ summary: brain.summary.slice(0, 2000) }).eq("id", conv.id);

  const gotPhone = !!phone && !lead?.phone;
  const hot = stageChanged && leadAfter && ["demo", "trial"].includes(leadAfter.stage);
  if (handoff || gotPhone || hot || (created && leadAfter?.stage !== "qualifying")) {
    const why = handoff ? `نیاز به شما: ${brain.handoff?.reason || "سؤال خارج از دانش"}` : gotPhone ? "شماره داد" : `مرحله: ${STAGE_FA[leadAfter!.stage]}`;
    await notifyFounder(
      [
        `🔔 #C${conv.code} · ${CHANNEL_FA[conv.channel]} — ${why}`,
        leadAfter ? `سرنخ #L${leadAfter.code}: ${leadAfter.name ?? "بی‌نام"} · ${leadAfter.clinic_type ?? facts.clinic_kind ?? "نوع نامعلوم"}${leadAfter.city ? ` · ${leadAfter.city}` : ""}${leadAfter.phone ? ` · ${leadAfter.phone}` : ""} · ${STAGE_FA[leadAfter.stage]}${leadAfter.score ? ` · ${leadAfter.score}` : ""}` : "",
        brain.summary ? `خلاصه: ${brain.summary}` : "",
        `آخرین پیام مشتری: ${text}`,
        `جواب ربات: ${reply}`,
        "برای جواب دادن خودت، روی همین پیام Reply کن.",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  return { reply, conversation: conv };
}

/** پیام مؤسس به مشتری: ذخیره، ارسال در کانال، و ساکت کردن ربات تا وقتی مؤسس برش گرداند. */
export async function sendTeamMessage(conv: Conversation, text: string, deliver: (c: Conversation, t: string) => Promise<boolean>) {
  await addMessage(conv, "team", text);
  await db().from("agent_conversations").update({ status: "human" }).eq("id", conv.id);
  return deliver(conv, text);
}
