import "server-only";

// تماس با DeepSeek (سازگار با OpenAI). کلید فقط سمت سرور است و هرگز لاگ نمی‌شود.
// همه‌ی خروجی‌ها JSON سخت‌گیر هستند تا کد تصمیم نهایی را بگیرد، نه متن آزاد مدل.

export type ChatMessage =
  | { role: "system" | "user" | "assistant"; content: string }
  | { role: "assistant"; content: string | null; tool_calls: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };
export type ToolSpec = { type: "function"; function: { name: string; description: string; parameters: object } };

export const MODEL_FAST = process.env.AGENT_MODEL_FAST || "deepseek-flash";
export const MODEL_SMART = process.env.AGENT_MODEL_SMART || "deepseek-v4-pro";

type Options = { model?: string; temperature?: number; maxTokens?: number; json?: boolean; tools?: ToolSpec[]; timeoutMs?: number; tries?: number };

export class LlmError extends Error {}

export async function chat(messages: ChatMessage[], opts: Options = {}) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) throw new LlmError("DEEPSEEK_API_KEY is not set");
  const body: Record<string, unknown> = {
    model: opts.model ?? MODEL_FAST,
    messages,
    temperature: opts.temperature ?? 0.3,
    max_tokens: opts.maxTokens ?? 700,
  };
  if (opts.json) body.response_format = { type: "json_object" };
  if (opts.tools?.length) body.tools = opts.tools;

  let last = "";
  for (let attempt = 0; attempt < (opts.tries ?? 3); attempt++) {
    try {
      const res = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000),
      });
      if (res.status === 429 || res.status >= 500) {
        last = `http ${res.status}`;
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new LlmError(`http ${res.status}`);
      const data = await res.json();
      const msg = data.choices?.[0]?.message;
      return { content: (msg?.content as string | null) ?? "", toolCalls: (msg?.tool_calls as ToolCall[] | undefined) ?? [] };
    } catch (e) {
      if (e instanceof LlmError) throw e;
      last = "network";
    }
  }
  throw new LlmError(`deepseek failed: ${last}`);
}

/** JSON را از خروجی مدل بیرون می‌کشد؛ اگر خراب بود null. */
export function parseJson<T>(text: string): T | null {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return JSON.parse(t) as T;
  } catch {
    const m = t.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]) as T;
    } catch {
      return null;
    }
  }
}
