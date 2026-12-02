import { problem } from "./problem";
import { clientIp, rateLimit, type PolicyName } from "./ratelimit";

export const CACHE_READ = "public, s-maxage=60, stale-while-revalidate=300";

/**
 * Wraps a GET handler: rate limit, RFC 9457 errors, cache headers. Handlers return plain data or a Response;
 * thrown errors become a generic 500 problem (logged without secrets) so internals never leak.
 */
export async function handle(req: Request, opts: { policy?: PolicyName; cache?: string; key?: string }, fn: () => Promise<unknown | Response>): Promise<Response> {
  const policy = opts.policy ?? "read";
  const rl = await rateLimit(policy, `${opts.key ?? "ip"}:${clientIp(req)}`);
  const rlHeaders = { "ratelimit-limit": String(rl.limit), "ratelimit-remaining": String(rl.remaining) };
  if (!rl.ok) {
    return problem(429, "rate-limited", "Too many requests", `Limit is ${rl.limit} per minute for this route. Try again in ${rl.retryAfter} seconds.`, { ...rlHeaders, "retry-after": String(rl.retryAfter) });
  }
  try {
    const out = await fn();
    if (out instanceof Response) {
      for (const [k, v] of Object.entries(rlHeaders)) out.headers.set(k, v);
      return out;
    }
    return new Response(JSON.stringify(out), {
      headers: { "content-type": "application/json", "cache-control": opts.cache ?? CACHE_READ, ...rlHeaders },
    });
  } catch (e) {
    console.error(JSON.stringify({ evt: "api-error", path: new URL(req.url).pathname, error: e instanceof Error ? e.message : String(e) }));
    return problem(500, "internal", "Something went wrong on our side", "Try again in a moment.", rlHeaders);
  }
}

export { ROLLUP_ID } from "./ids";
