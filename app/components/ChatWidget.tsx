"use client";

import { useEffect, useRef, useState } from "react";
import { IconChat } from "./Icons";

// چت سایت با دستیار فروش مدیلینک. شناسه‌ی جلسه فقط در همین مرورگر است.
// اگر همکار از تلگرام جواب بدهد، پیامش با polling (هر ۸ ثانیه وقتی پنجره باز است) می‌رسد.

type Msg = { id: number; role: "lead" | "bot" | "team"; content: string };

const KEY = "medilink-chat";
const GREETING = "سلام 👋 من دستیار مدیلینک هستم. درباره‌ی نوبت‌دهی، پیامک یادآوری یا هر چیز دیگری از مدیلینک بپرسید.";

function load(): { sessionId: string; messages: Msg[]; lastId: number } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { sessionId: crypto.randomUUID(), messages: [], lastId: 0 };
}

function save(state: { sessionId: string; messages: Msg[]; lastId: number }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, messages: state.messages.slice(-60) }));
  } catch {}
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{ sessionId: string; messages: Msg[]; lastId: number } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state) save(state);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [state, open]);

  // جواب همکار
  useEffect(() => {
    if (!open || !state || !state.messages.length) return;
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/agent/chat?sessionId=${state.sessionId}&after=${state.lastId}`, { cache: "no-store" });
        const j: { messages: Msg[] } = await r.json();
        const fresh = j.messages.filter((m) => m.role === "team");
        if (!j.messages.length) return;
        setState((s) =>
          s ? { ...s, lastId: Math.max(s.lastId, ...j.messages.map((m) => m.id)), messages: fresh.length ? [...s.messages, ...fresh] : s.messages } : s,
        );
      } catch {}
    }, 8000);
    return () => clearInterval(t);
  }, [open, state?.sessionId, state?.lastId, state?.messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy || !state) return;
    setText("");
    setError("");
    setBusy(true);
    const mine: Msg = { id: -Date.now(), role: "lead", content: value };
    setState((s) => (s ? { ...s, messages: [...s.messages, mine] } : s));
    try {
      const r = await fetch("/api/agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: state.sessionId, text: value }),
      });
      if (r.status === 429) throw new Error("پیام‌ها زیاد شد؛ چند دقیقه‌ی دیگر دوباره بنویسید.");
      if (!r.ok) throw new Error("پیام نرسید. دوباره امتحان کنید.");
      const j: { reply: string | null; lastId: number } = await r.json();
      setState((s) =>
        s
          ? {
              ...s,
              lastId: Math.max(s.lastId, j.lastId),
              messages: j.reply ? [...s.messages, { id: j.lastId, role: "bot", content: j.reply }] : s.messages,
            }
          : s,
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!state) setState(load());
          setOpen((o) => !o);
        }}
        aria-label={open ? "بستن گفتگو" : "گفتگو با دستیار مدیلینک"}
        className="fixed bottom-2.5 left-3 z-50 flex h-11 w-11 sm:bottom-24 sm:left-5 sm:h-14 sm:w-14 items-center justify-center rounded-full gradient-primary text-white shadow-lg transition-transform hover:scale-105"
      >
        {open ? <span className="text-2xl leading-none">×</span> : <IconChat className="h-6 w-6 sm:h-7 sm:w-7" />}
      </button>

      {open && state && (
        <div
          role="dialog"
          aria-label="گفتگو با دستیار مدیلینک"
          className="fixed bottom-20 sm:bottom-40 left-4 right-4 z-50 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-cream-300 bg-white shadow-2xl sm:left-5 sm:right-auto sm:w-[370px]"
        >
          <div className="gradient-primary px-4 py-3 text-white">
            <p className="m-0 text-sm font-extrabold">دستیار مدیلینک</p>
            <p className="m-0 text-xs text-white/85">معمولاً در چند ثانیه جواب می‌دهد</p>
          </div>
          <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto bg-cream-100 p-3 text-sm leading-7">
            <Bubble role="bot" content={GREETING} />
            {state.messages.map((m) => (
              <Bubble key={m.id} role={m.role} content={m.content} />
            ))}
            {busy && <p className="m-0 text-xs text-ink-400">در حال نوشتن…</p>}
          </div>
          {error && <p className="m-0 bg-bad-50 px-3 py-2 text-xs text-bad-500">{error}</p>}
          <form onSubmit={send} className="flex gap-2 border-t border-cream-200 p-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder="پیامتان را بنویسید…"
              className="flex-1 rounded-xl border border-cream-300 px-3 py-2 text-sm focus:border-brand-300 focus:outline-none"
              aria-label="متن پیام"
            />
            <button
              type="submit"
              disabled={busy || !text.trim()}
              className="rounded-xl bg-brand-400 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              ارسال
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function Bubble({ role, content }: { role: Msg["role"]; content: string }) {
  const mine = role === "lead";
  return (
    <div className={`flex ${mine ? "justify-start" : "justify-end"}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 ${
          mine ? "bg-brand-400 text-white" : "bg-white text-ink-900 shadow-sm"
        }`}
      >
        {role === "team" && <span className="mb-1 block text-[11px] font-bold text-brand-600">همکار مدیلینک</span>}
        {linkify(content)}
      </div>
    </div>
  );
}

function linkify(text: string) {
  const parts = text.split(/(https?:\/\/[^\s)،]+)/g);
  return parts.map((p, i) =>
    /^https?:\/\//.test(p) ? (
      <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="underline" dir="ltr">
        {p.replace(/^https?:\/\//, "")}
      </a>
    ) : (
      p
    ),
  );
}
