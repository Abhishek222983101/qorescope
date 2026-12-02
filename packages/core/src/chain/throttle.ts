/**
 * One shared, polite fetch for every chain read: serial scheduling with a minimum gap,
 * retry with backoff on 429 / 5xx / network errors, Retry-After honoured, hard timeout.
 * The public REST rate-limits per IP (HTTP 429), so everything goes through this.
 */
export interface ThrottleOptions {
  /** Max requests per second (default 4 → 250 ms gap). */
  rps?: number;
  retries?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
  onRetry?: (info: { url: string; status: number | "network"; attempt: number }) => void;
}

export interface ThrottledFetch {
  (input: string | URL | Request, init?: RequestInit): Promise<Response>;
  stats: { requests: number; retries: number; http429: number };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createThrottledFetch(opts: ThrottleOptions = {}): ThrottledFetch {
  const gap = 1000 / (opts.rps ?? 4);
  const retries = opts.retries ?? 5;
  const timeoutMs = opts.timeoutMs ?? 20_000;
  const base = opts.fetchImpl ?? fetch;
  let nextSlot = 0;
  const stats = { requests: 0, retries: 0, http429: 0 };

  async function slot() {
    const now = Date.now();
    const at = Math.max(now, nextSlot);
    nextSlot = at + gap;
    if (at > now) await sleep(at - now);
  }

  const f = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      await slot();
      stats.requests++;
      try {
        const res = await base(input, { ...init, signal: AbortSignal.timeout(timeoutMs) });
        if (res.status === 429 || res.status >= 500) {
          if (res.status === 429) stats.http429++;
          if (attempt === retries) return res;
          const ra = Number(res.headers.get("retry-after"));
          const wait = Number.isFinite(ra) && ra > 0 ? ra * 1000 : Math.min(500 * 2 ** attempt, 8000);
          stats.retries++;
          opts.onRetry?.({ url, status: res.status, attempt });
          nextSlot = Math.max(nextSlot, Date.now() + wait);
          await res.body?.cancel().catch(() => undefined);
          continue;
        }
        return res;
      } catch (e) {
        lastErr = e;
        if (attempt === retries) throw e;
        stats.retries++;
        opts.onRetry?.({ url, status: "network", attempt });
        nextSlot = Math.max(nextSlot, Date.now() + Math.min(500 * 2 ** attempt, 8000));
      }
    }
    throw lastErr;
  }) as ThrottledFetch;
  f.stats = stats;
  return f;
}
