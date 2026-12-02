import "server-only";
import { timingSafeEqual } from "node:crypto";

export function safeEqual(given: string | null, expected: string | undefined) {
  if (!expected) return false;
  const a = Buffer.from(given ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
