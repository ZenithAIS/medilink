import "server-only";
import { chat, MODEL_FAST, type ChatMessage, type ToolSpec } from "./llm";
import { sendText } from "./bot";
import { deliverToLead, FOUNDER_PREFIX } from "./deliver";
import { sendTeamMessage } from "./lead";
import {
  activeInstructions,
  addMessage,
  db,
  getConversationByCode,
  getLeadByCode,
  getOrCreateConversation,
  LEAD_COLS,
  recentMessages,
  STAGE_FA,
  STAGES,
  type Lead,
  type Stage,
} from "./store";

// ایجنت مؤسس (معادل CEO Copilot رزا): آمار و گزارش، جست‌وجوی سرنخ، تغییر رفتار ربات، اصلاح دانش،
// و پیام دادن به مشتری. هر نوشتنی اول پیشنهاد می‌شود و فقط با «بله»ی مؤسس اجرا می‌شود.

type Pending =
  | { type: "instruction"; summary: string; applies_to: "lead" | "founder" | "all"; paraphrase: string }
  | { type: "disable_instruction"; id: number; summary: string }
  | { type: "kb_upsert"; slug: string; title: string; body: string }
  | { type: "kb_delete"; slug: string }
  | { type: "lead_update"; code: number; stage?: Stage; note?: string }
  | { type: "message_lead"; conversation_code: number; text: string }
  | { type: "bot_resume"; conversation_code: number };

const YES_RE = /^(بله|آره|اره|باشه|اوکی|ok|okay|yes|y|تایید|تأیید|انجام بده|بزن|اعمال کن)[.!؟?\s]*$/i;
const NO_RE = /^(نه|خیر|لغو|کنسل|no|n|cancel|بیخیال|بی‌خیال)[.!؟?\s]*$/i;

const tehranDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(d);

// ---------------- ابزارهای خواندنی ----------------

async function stats(days: number) {
  const since = new Date(Date.now() - Math.min(Math.max(days, 1), 365) * 86_400_000).toISOString();
  const sb = db();
  const [leads, convs, human, msgs] = await Promise.all([
    sb.from("leads").select("stage, source, score, created_at").gte("created_at", since).limit(2000),
    sb.from("agent_conversations").select("channel, created_at", { count: "exact" }).gte("created_at", since).not("external_id", "like", `${FOUNDER_PREFIX}%`),
    sb.from("agent_conversations").select("code", { count: "exact", head: true }).eq("status", "human"),
    sb.from("agent_messages").select("role", { count: "exact" }).gte("created_at", since).limit(5000),
  ]);
  const by = (rows: Record<string, unknown>[] | null, k: string) =>
    (rows ?? []).reduce<Record<string, number>>((a, r) => ((a[String(r[k] ?? "—")] = (a[String(r[k] ?? "—")] ?? 0) + 1), a), {});
  const all = await sb.from("leads").select("stage").limit(5000);
  return {
    period_days: days,
    new_leads: leads.data?.length ?? 0,
    new_leads_by_source: by(leads.data, "source"),
    new_leads_by_stage: by(leads.data, "stage"),
    new_leads_by_score: by(leads.data, "score"),
    pipeline_all_time: by(all.data, "stage"),
    new_conversations: convs.count ?? 0,
    conversations_by_channel: by(convs.data, "channel"),
    conversations_waiting_for_human: human.count ?? 0,
    messages_by_role: by(msgs.data, "role"),
    today_tehran: tehranDate(),
  };
}

async function listLeads(args: { stage?: string; query?: string; limit?: number }) {
  let q = db().from("leads").select(LEAD_COLS).order("created_at", { ascending: false }).limit(Math.min(args.limit ?? 10, 30));
  if (args.stage && STAGES.includes(args.stage as Stage)) q = q.eq("stage", args.stage);
  if (args.query) {
    const s = args.query.replace(/[%,()]/g, " ").trim();
    if (s) q = q.or(`name.ilike.%${s}%,city.ilike.%${s}%,clinic_type.ilike.%${s}%,phone.ilike.%${s}%`);
  }
  const { data } = await q;
  return ((data ?? []) as Lead[]).map((l) => ({
    code: `L${l.code}`,
    name: l.name,
    clinic_type: l.clinic_type,
    city: l.city,
    phone: l.phone,
    stage: STAGE_FA[l.stage],
    score: l.score,
    source: l.source,
    facts: l.facts,
    note: l.notes?.slice(-300) ?? null,
    created_at: l.created_at,
  }));
}

async function leadDetail(code: number) {
  const lead = await getLeadByCode(code);
  if (!lead) return { error: "سرنخی با این کد نیست" };
  const { data: conv } = await db().from("agent_conversations").select("id, code, channel, status, summary").eq("lead_id", lead.id).maybeSingle();
  const msgs = conv ? await recentMessages(conv.id, 12) : [];
  return {
    lead: { ...lead, code: `L${lead.code}`, stage: STAGE_FA[lead.stage] },
    conversation: conv ? { code: `C${conv.code}`, channel: conv.channel, status: conv.status, summary: conv.summary } : null,
    last_messages: msgs.map((m) => `${m.role}: ${m.content}`),
  };
}

async function listConversations(args: { status?: string; limit?: number }) {
  let q = db()
    .from("agent_conversations")
    .select("code, channel, status, display_name, summary, last_message_at, lead_id")
    .not("external_id", "like", `${FOUNDER_PREFIX}%`)
    .order("last_message_at", { ascending: false })
    .limit(Math.min(args.limit ?? 10, 30));
  if (args.status && ["bot", "human", "closed"].includes(args.status)) q = q.eq("status", args.status);
  const { data } = await q;
  return (data ?? []).map((c) => ({ ...c, code: `C${c.code}` }));
}

async function listKb() {
  const { data } = await db().from("agent_kb").select("slug, title, body, active").order("updated_at", { ascending: false }).limit(50);
  return (data ?? []).map((d) => ({ ...d, body: d.body.slice(0, 400) }));
}

// ---------------- تعریف ابزارها برای مدل ----------------

const fn = (name: string, description: string, properties: object, required: string[] = []): ToolSpec => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required } },
});

const TOOLS: ToolSpec[] = [
  fn("stats", "آمار سرنخ‌ها و گفتگوها در N روز اخیر و قیف کل.", { days: { type: "integer" } }, ["days"]),
  fn("list_leads", "فهرست سرنخ‌ها، با فیلتر مرحله یا جست‌وجو (نام، شهر، نوع، شماره).", {
    stage: { type: "string", enum: STAGES },
    query: { type: "string" },
    limit: { type: "integer" },
  }),
  fn("lead_detail", "جزئیات یک سرنخ با کد (عدد بعد از L) و آخرین پیام‌هایش.", { code: { type: "integer" } }, ["code"]),
  fn("list_conversations", "گفتگوهای اخیر؛ status=human یعنی منتظر شما.", { status: { type: "string", enum: ["bot", "human", "closed"] }, limit: { type: "integer" } }),
  fn("list_instructions", "دستورهای فعال شما برای ربات.", {}),
  fn("list_kb", "دانشی که شما به ربات اضافه کرده‌اید.", {}),
  fn("propose_instruction", "پیشنهاد یک دستور رفتاری دائمی برای ربات (لحن، چه بپرسد، چه نگوید، اولویت‌ها). منتظر بله می‌ماند.", {
    summary: { type: "string", description: "دستور کوتاه و دقیق، خطاب به ربات" },
    applies_to: { type: "string", enum: ["lead", "founder", "all"] },
    paraphrase: { type: "string", description: "برداشت تو، به زبان ساده برای مؤسس، با یک مثال قبل/بعد" },
  }, ["summary", "applies_to", "paraphrase"]),
  fn("propose_disable_instruction", "غیرفعال کردن یک دستور با id. منتظر بله.", { id: { type: "integer" } }, ["id"]),
  fn("propose_kb_upsert", "افزودن یا اصلاح یک واقعیت/متن در دانش ربات (مثلاً ساعت کاری، شرایط، جواب یک سؤال). منتظر بله.", {
    slug: { type: "string", description: "شناسه‌ی انگلیسی کوچک با خط تیره" },
    title: { type: "string" },
    body: { type: "string" },
  }, ["slug", "title", "body"]),
  fn("propose_kb_delete", "حذف یک مورد از دانش افزوده‌شده. منتظر بله.", { slug: { type: "string" } }, ["slug"]),
  fn("propose_lead_update", "تغییر مرحله‌ی سرنخ و/یا افزودن یادداشت. منتظر بله.", {
    code: { type: "integer" },
    stage: { type: "string", enum: STAGES },
    note: { type: "string" },
  }, ["code"]),
  fn("propose_message_lead", "فرستادن پیام از طرف تیم به مشتریِ یک گفتگو (کد عدد بعد از C). ربات در آن گفتگو ساکت می‌شود. منتظر بله.", {
    conversation_code: { type: "integer" },
    text: { type: "string" },
  }, ["conversation_code", "text"]),
  fn("propose_bot_resume", "برگرداندن یک گفتگو به ربات. منتظر بله.", { conversation_code: { type: "integer" } }, ["conversation_code"]),
];

function describe(p: Pending): string {
  switch (p.type) {
    case "instruction":
      return `دستور جدید برای ربات (${p.applies_to === "lead" ? "گفتگو با مشتری" : p.applies_to === "founder" ? "گفتگو با شما" : "همه"}):\n«${p.summary}»\n\n${p.paraphrase}`;
    case "disable_instruction":
      return `غیرفعال کردن دستور ${p.id}: «${p.summary}»`;
    case "kb_upsert":
      return `افزودن/اصلاح دانش «${p.title}» (${p.slug}):\n${p.body}`;
    case "kb_delete":
      return `حذف دانش «${p.slug}»`;
    case "lead_update":
      return `سرنخ L${p.code}:${p.stage ? ` مرحله ← ${STAGE_FA[p.stage]}` : ""}${p.note ? `\nیادداشت: ${p.note}` : ""}`;
    case "message_lead":
      return `پیام به گفتگوی C${p.conversation_code}:\n«${p.text}»\n(ربات در این گفتگو ساکت می‌شود)`;
    case "bot_resume":
      return `برگرداندن گفتگوی C${p.conversation_code} به ربات`;
  }
}

async function propose(chatId: string, p: Pending) {
  await db().from("agent_pending").upsert({ chat_id: chatId, action: p, created_at: new Date().toISOString() });
  return { proposed: true, confirmation_text: `${describe(p)}\n\nاعمال کنم؟ «بله» یا «نه»` };
}

async function execute(p: Pending): Promise<string> {
  const sb = db();
  switch (p.type) {
    case "instruction": {
      const { data } = await sb.from("agent_instructions").insert({ summary: p.summary.slice(0, 500), applies_to: p.applies_to, paraphrase: p.paraphrase.slice(0, 1000) }).select("id").single();
      return `✅ دستور ${data?.id ?? ""} فعال شد. از پیام بعدی ربات رعایتش می‌کند.`;
    }
    case "disable_instruction":
      await sb.from("agent_instructions").update({ active: false }).eq("id", p.id);
      return `✅ دستور ${p.id} غیرفعال شد.`;
    case "kb_upsert": {
      const slug = p.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 60) || "note";
      await sb.from("agent_kb").upsert({ slug, title: p.title.slice(0, 120), body: p.body.slice(0, 8000), active: true, updated_at: new Date().toISOString() });
      return `✅ دانش «${p.title}» ذخیره شد.`;
    }
    case "kb_delete":
      await sb.from("agent_kb").update({ active: false }).eq("slug", p.slug);
      return `✅ «${p.slug}» از دانش ربات برداشته شد.`;
    case "lead_update": {
      const lead = await getLeadByCode(p.code);
      if (!lead) return "سرنخی با این کد پیدا نشد.";
      const upd: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (p.stage) upd.stage = p.stage;
      if (p.note) upd.notes = `${lead.notes ? `${lead.notes}\n` : ""}[${tehranDate()}] ${p.note}`.slice(-4000);
      await sb.from("leads").update(upd).eq("id", lead.id);
      return `✅ سرنخ L${p.code} به‌روز شد.`;
    }
    case "message_lead": {
      const conv = await getConversationByCode(p.conversation_code);
      if (!conv) return "گفتگویی با این کد پیدا نشد.";
      const ok = await sendTeamMessage(conv, p.text, deliverToLead);
      return ok ? `✅ پیام به C${conv.code} رسید. ربات در این گفتگو ساکت است؛ برای برگرداندن بنویس /bot ${conv.code}` : "⚠️ پیام ذخیره شد ولی به کانال مشتری نرسید.";
    }
    case "bot_resume":
      await sb.from("agent_conversations").update({ status: "bot" }).eq("code", p.conversation_code);
      return `✅ گفتگوی C${p.conversation_code} دوباره دست ربات است.`;
  }
}

async function runTool(chatId: string, name: string, args: Record<string, unknown>) {
  const n = (v: unknown) => Number(String(v ?? "").replace(/\D/g, ""));
  switch (name) {
    case "stats":
      return stats(n(args.days) || 7);
    case "list_leads":
      return listLeads(args as { stage?: string; query?: string; limit?: number });
    case "lead_detail":
      return leadDetail(n(args.code));
    case "list_conversations":
      return listConversations(args as { status?: string; limit?: number });
    case "list_instructions": {
      const { data } = await db().from("agent_instructions").select("id, applies_to, summary").eq("active", true).order("id");
      return data ?? [];
    }
    case "list_kb":
      return listKb();
    case "propose_instruction":
      return propose(chatId, {
        type: "instruction",
        summary: String(args.summary ?? ""),
        applies_to: (["lead", "founder", "all"].includes(String(args.applies_to)) ? args.applies_to : "lead") as "lead",
        paraphrase: String(args.paraphrase ?? ""),
      });
    case "propose_disable_instruction": {
      const { data } = await db().from("agent_instructions").select("id, summary").eq("id", n(args.id)).maybeSingle();
      if (!data) return { error: "دستوری با این شماره نیست" };
      return propose(chatId, { type: "disable_instruction", id: data.id, summary: data.summary });
    }
    case "propose_kb_upsert":
      return propose(chatId, { type: "kb_upsert", slug: String(args.slug ?? "note"), title: String(args.title ?? ""), body: String(args.body ?? "") });
    case "propose_kb_delete":
      return propose(chatId, { type: "kb_delete", slug: String(args.slug ?? "") });
    case "propose_lead_update": {
      const stage = STAGES.includes(args.stage as Stage) ? (args.stage as Stage) : undefined;
      return propose(chatId, { type: "lead_update", code: n(args.code), stage, note: args.note ? String(args.note) : undefined });
    }
    case "propose_message_lead":
      return propose(chatId, { type: "message_lead", conversation_code: n(args.conversation_code), text: String(args.text ?? "").slice(0, 2000) });
    case "propose_bot_resume":
      return propose(chatId, { type: "bot_resume", conversation_code: n(args.conversation_code) });
  }
  return { error: "ابزار ناشناخته" };
}

function founderSystem(rules: string[]) {
  return [
    "تو «دستیار مدیرعامل» مدیلینک هستی و فقط با مؤسس حرف می‌زنی (در تلگرام). مدیلینک نرم‌افزار نوبت‌دهی و مدیریت بیمار برای کلینیک‌هاست.",
    "فارسیِ خودمانی، کوتاه و سرراست: اول جواب، بعد جزئیات. بدون تعارف. متن ساده‌ی تلگرام: بدون Markdown و بدون ستاره؛ برای فهرست از • استفاده کن.",
    "قانون صفر: هیچ عددی را حدس نزن. آمار و سرنخ‌ها را فقط از ابزارها بگو، همین الان صدایشان بزن.",
    "برای هر تغییر (دستور برای ربات، دانش، مرحله‌ی سرنخ، پیام به مشتری) فقط ابزار propose_… را صدا بزن و متن confirmation_text را عیناً به مؤسس برگردان. هرگز نگو «انجام شد» مگر بعد از «بله».",
    "«از این به بعد…»، «همیشه…»، «هیچ‌وقت…»، «لحن…» یعنی دستور رفتاری (propose_instruction). اصلاح یک واقعیت (ساعت، شرایط، جواب یک سؤال، قیمت) یعنی دانش (propose_kb_upsert).",
    "کد سرنخ‌ها با L و کد گفتگوها با C نمایش داده می‌شود (مثلاً L12، C7).",
    `امروز (تهران): ${tehranDate()}`,
    rules.length ? `دستورهای مؤسس برای خودت:\n${rules.map((r) => `- ${r}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** کارهایی که بدون مدل انجام شد هم در تاریخچه می‌ماند تا مدل وضعیت را درست بداند. */
async function remember(chatId: string, said: string, result: string) {
  const conv = await getOrCreateConversation("telegram", `${FOUNDER_PREFIX}${chatId}`, "founder");
  await addMessage(conv, "lead", said);
  await addMessage(conv, "bot", result);
}

/** تمام پیام‌های چتِ مؤسس از اینجا می‌گذرد. */
export async function handleFounderMessage(chatId: string, text: string, replyToText?: string): Promise<string> {
  const t = text.trim();
  const sb = db();

  // ۱) جواب مستقیم به اعلان یک گفتگو (Reply روی پیامی که #C دارد).
  const replyCode = replyToText?.match(/#C(\d+)/)?.[1];
  if (replyCode && !t.startsWith("/")) {
    const conv = await getConversationByCode(Number(replyCode));
    if (!conv) return "این گفتگو پیدا نشد.";
    const ok = await sendTeamMessage(conv, t, deliverToLead);
    const result = ok
      ? `✅ به C${conv.code} فرستاده شد. ربات در این گفتگو ساکت است تا بنویسی /bot ${conv.code}`
      : "⚠️ پیام ذخیره شد ولی به کانال مشتری نرسید.";
    await remember(chatId, `(جواب مستقیم به C${conv.code}) ${t}`, result);
    return result;
  }

  // ۲) فرمان‌های کوتاه.
  const botCmd = t.match(/^\/bot\s+C?(\d+)/i);
  if (botCmd) {
    const result = await execute({ type: "bot_resume", conversation_code: Number(botCmd[1]) });
    await remember(chatId, t, result);
    return result;
  }
  if (/^\/(start|help)/.test(t)) {
    return [
      "سلام! من دستیار مدیلینک هستم. چند نمونه:",
      "• امروز چند سرنخ داشتیم؟",
      "• سرنخ‌های داغ این هفته رو نشونم بده",
      "• L12 رو بذار مرحله‌ی دمو و یادداشت کن فردا پیام بدم",
      "• از این به بعد اول اسم کلینیک رو بپرس",
      "• ساعت جواب‌گویی ما ۹ تا ۱۸ شنبه تا چهارشنبه است",
      "• گزارش امروز",
      "برای جواب دادن به یک مشتری، روی اعلانش Reply کن. برای برگرداندن گفتگو به ربات: /bot شماره",
    ].join("\n");
  }

  // ۳) بله/نه برای کار در انتظار.
  const { data: pend } = await sb.from("agent_pending").select("action, created_at").eq("chat_id", chatId).maybeSingle();
  const fresh = pend && Date.now() - new Date(pend.created_at).getTime() < 30 * 60_000;
  if (YES_RE.test(t) || NO_RE.test(t)) {
    if (!fresh) return "چیزی منتظر تأیید نیست. دوباره بگو چه کار کنم.";
    await sb.from("agent_pending").delete().eq("chat_id", chatId);
    const result = NO_RE.test(t) ? "باشه، لغو شد." : await execute(pend!.action as Pending);
    await remember(chatId, t, result);
    return result;
  }

  // ۴) گفتگوی آزاد با ابزارها.
  const conv = await getOrCreateConversation("telegram", `${FOUNDER_PREFIX}${chatId}`, "founder");
  if (conv.status !== "closed") await sb.from("agent_conversations").update({ status: "closed" }).eq("id", conv.id);
  const history = await recentMessages(conv.id, 12);
  await addMessage(conv, "lead", t);

  if (/^(گزارش|بریفینگ|خلاصه)( امروز| روزانه)?[.!؟?\s]*$/.test(t)) {
    const report = await dailyBriefing();
    await addMessage(conv, "bot", report);
    return report;
  }

  const rules = (await activeInstructions("founder")).map((r) => r.summary);
  const messages: ChatMessage[] = [
    { role: "system", content: founderSystem(rules) },
    ...history.map((m) => ({ role: (m.role === "lead" ? "user" : "assistant") as "user" | "assistant", content: m.content })),
    { role: "user", content: t },
  ];

  let answer = "";
  for (let step = 0; step < 5; step++) {
    const out = await chat(messages, { model: MODEL_FAST, tools: TOOLS, temperature: 0.2, maxTokens: 3000 });
    if (!out.toolCalls.length) {
      answer = out.content;
      break;
    }
    messages.push({ role: "assistant", content: out.content || null, tool_calls: out.toolCalls });
    for (const call of out.toolCalls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {}
      let result: unknown;
      try {
        result = await runTool(chatId, call.function.name, args);
      } catch (e) {
        result = { error: (e as Error).message };
      }
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result).slice(0, 12_000) });
    }
  }
  answer = answer.replace(/\*\*|__|^#+\s*/gm, "").trim() || "متوجه نشدم؛ یک بار دیگر بگو چه می‌خواهی.";
  await addMessage(conv, "bot", answer.slice(0, 4000));
  return answer;
}

// ---------------- گزارش روزانه ----------------

export async function dailyBriefing(): Promise<string> {
  const s24 = await stats(1);
  const s7 = await stats(7);
  const waiting = await listConversations({ status: "human", limit: 10 });
  const hot = (await listLeads({ limit: 30 })).filter((l) => l.score === "hot" || ["درخواست دمو", "دوره‌ی آزمایشی"].includes(l.stage)).slice(0, 8);
  const { data: stale } = await db()
    .from("leads")
    .select("code, name, clinic_type, stage, updated_at")
    .in("stage", ["new", "qualifying", "interested", "demo"])
    .lt("updated_at", new Date(Date.now() - 2 * 86_400_000).toISOString())
    .order("updated_at")
    .limit(8);
  const data = { last_24h: s24, last_7d: s7, waiting_for_you: waiting, hot_leads: hot, stuck_over_48h: (stale ?? []).map((l) => ({ ...l, code: `L${l.code}` })) };
  try {
    const out = await chat(
      [
        {
          role: "system",
          content:
            "تو تحلیلگر فروش مدیلینک هستی. از روی داده‌ی JSON یک گزارش صبحگاهی کوتاه فارسی برای مؤسس بنویس، متن ساده بدون Markdown:\n" +
            "۱) تیتر یک‌خطی وضعیت\n۲) عددها: سرنخ ۲۴ ساعت و ۷ روز، از کدام کانال\n۳) کسانی که منتظر شما هستند و سرنخ‌های داغ (با کد L/C)\n۴) سرنخ‌های مانده\n۵) ۲ تا ۳ پیشنهاد عملی برای امروز.\n" +
            "هیچ عددی را که در داده نیست نساز. اگر داده خالی است، صادقانه بگو و پیشنهاد جذب بده. ارتباط با مشتری فقط با پیام واتساپ یا تلگرام است، هرگز «تماس بگیرید». کوتاه: حداکثر ۱۵ خط.",
        },
        { role: "user", content: JSON.stringify(data) },
      ],
      { model: MODEL_FAST, temperature: 0.2, maxTokens: 4000, timeoutMs: 50_000, tries: 2 },
    );
    return out.content.trim() || "گزارش امروز آماده نشد.";
  } catch {
    return `گزارش خودکار آماده نشد. عددها: ${s24.new_leads} سرنخ در ۲۴ ساعت، ${s7.new_leads} در ۷ روز، ${waiting.length} گفتگو منتظر شما.`;
  }
}

export async function sendDailyBriefing(chatId: string) {
  const day = tehranDate();
  const { data: done } = await db().from("agent_briefings").select("briefing_date").eq("briefing_date", day).maybeSingle();
  if (done) return false;
  const text = await dailyBriefing();
  // گزارشِ ناموفق ذخیره نمی‌شود تا اجرای بعدی دوباره تلاش کند.
  if (!/آماده نشد/.test(text.slice(0, 40))) await db().from("agent_briefings").upsert({ briefing_date: day, message: text });
  return sendText(chatId, `☀️ گزارش امروز\n\n${text}`);
}
