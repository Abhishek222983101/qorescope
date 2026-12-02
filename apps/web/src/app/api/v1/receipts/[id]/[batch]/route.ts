import { handle } from "@/lib/api";
import { ROLLUP_ID } from "@/lib/ids";
import { problem } from "@/lib/problem";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { receiptFor } from "@/lib/receipts";

/** A cold check makes about six reads of the chain, so give it room. */
export const maxDuration = 30;

export async function GET(req: Request, ctx: { params: Promise<{ id: string; batch: string }> }) {
  const { id, batch } = await ctx.params;
  const fresh = new URL(req.url).searchParams.get("fresh") === "1";
  return handle(req, { policy: "receipt", cache: fresh ? "no-store" : "public, s-maxage=60, stale-while-revalidate=120", key: "receipt" }, async () => {
    const n = Number(batch);
    if (!ROLLUP_ID.test(id)) return problem(400, "bad-rollup-id", "Not a valid rollup id", "Rollup ids use lowercase letters, digits and hyphens.");
    if (!/^\d{1,10}$/.test(batch) || !Number.isSafeInteger(n) || n > 1_000_000_000) return problem(400, "bad-batch", "Not a valid batch index", "A batch index is a whole number from 0.");
    if (fresh) {
      const rl = await rateLimit("receiptFresh", clientIp(req));
      if (!rl.ok) return problem(429, "rate-limited", "Too many fresh checks", `A fresh check re-reads the chain, so it is limited to ${rl.limit} per minute. Try again in ${rl.retryAfter} seconds.`, { "retry-after": String(rl.retryAfter) });
    }
    return receiptFor(id, n, fresh);
  });
}
