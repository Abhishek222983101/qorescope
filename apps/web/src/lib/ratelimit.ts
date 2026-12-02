import { Ratelimit } from "@upstash/ratelimit";
import { kv } from "./kv";

/**
 * Per-route rate limits, sliding window, keyed by route and client. Upstash Redis in production;
 * an in-memory fixed window when KV is not configured (local dev), with a warning once.
 */
export const POLICY = {
  read: { limit: 120, windowSec: 60 }, // cached JSON reads
  receipt: { limit: 20, windowSec: 60 }, // GET /receipts/{id}/{batch} (hits the chain on a cache miss)
  receiptFresh: { limit: 5, windowSec: 60 }, // ?fresh=1
  receiptVerify: { limit: 10, windowSec: 60 }, // POST /receipts/verify
  verdictDraft: { limit: 12, windowSec: 60 }, // POST /verdicts/draft per IP; the per-address limit in the route is 6
  verdictDraftAddr: { limit: 6, windowSec: 60 }, // per signer address
  verdictSignature: { limit: 12, windowSec: 60 },
  verdictFee: { limit: 8, windowSec: 60 },
  mcp: { limit: 30, windowSec: 60 }, // POST /api/mcp
  badge: { limit: 300, windowSec: 60 },
  auth: { limit: 10, windowSec: 60 }, // sign-in nonce and verify (the session check uses "read": it runs on every page)
  watchlist: { limit: 60, windowSec: 60 },
} as const;
export type PolicyName = keyof typeof POLICY;

export interface LimitResult {
  ok: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the window resets. */
  retryAfter: number;
}

const limiters = new Map<PolicyName, Ratelimit>();
const memory = new Map<string, { n: number; reset: number }>();
let warned = false;

export async function rateLimit(name: PolicyName, key: string): Promise<LimitResult> {
  const p = POLICY[name];
  const r = kv();
  if (r) {
    try {
      let l = limiters.get(name);
      if (!l) {
        l = new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(p.limit, `${p.windowSec} s`), prefix: `qs:rl:${name}`, analytics: false });
        limiters.set(name, l);
      }
      const res = await l.limit(key);
      return { ok: res.success, limit: res.limit, remaining: res.remaining, retryAfter: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)) };
    } catch (e) {
      // If Redis is unreachable, do not take the API down: fall through to the in-memory window.
      console.error(JSON.stringify({ evt: "ratelimit-redis-failed", error: e instanceof Error ? e.message : String(e) }));
    }
  } else if (!warned) {
    warned = true;
    console.warn(JSON.stringify({ evt: "ratelimit-memory-fallback", note: "KV_REST_API_URL/TOKEN not set" }));
  }
  const now = Date.now();
  const k = `${name}:${key}`;
  const cur = memory.get(k);
  if (!cur || cur.reset <= now) {
    memory.set(k, { n: 1, reset: now + p.windowSec * 1000 });
    return { ok: true, limit: p.limit, remaining: p.limit - 1, retryAfter: p.windowSec };
  }
  cur.n++;
  return { ok: cur.n <= p.limit, limit: p.limit, remaining: Math.max(0, p.limit - cur.n), retryAfter: Math.max(1, Math.ceil((cur.reset - now) / 1000)) };
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
