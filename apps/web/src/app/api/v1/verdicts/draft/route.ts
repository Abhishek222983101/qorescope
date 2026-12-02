import { z } from "zod";
import { handle } from "@/lib/api";
import { readJson } from "@/lib/body";
import { ROLLUP_ID } from "@/lib/ids";
import { problem } from "@/lib/problem";
import { rateLimit } from "@/lib/ratelimit";
import { createDraft } from "@/lib/verdicts";
import { isQorAddress } from "@/lib/verdict-logic";

export const maxDuration = 30;
const Body = z.object({ rollupId: z.string().regex(ROLLUP_ID), batch: z.number().int().min(0).max(1_000_000_000), address: z.string().max(100) }).strict();

/** Step 1: the server checks the receipt live and the signer's key, then returns the exact text to sign. */
export async function POST(req: Request) {
  return handle(req, { policy: "verdictDraft", cache: "no-store", key: "draft" }, async () => {
    const json = await readJson(req);
    if (json instanceof Response) return json;
    const p = Body.safeParse(json);
    if (!p.success || !isQorAddress(p.data.address)) return problem(400, "bad-request", "Expected a rollup id, a batch number and a qor1 address");
    const per = await rateLimit("verdictDraftAddr", p.data.address);
    if (!per.ok) return problem(429, "rate-limited", "Too many drafts for this account", `Try again in ${per.retryAfter} seconds.`, { "retry-after": String(per.retryAfter) });
    return createDraft(p.data);
  });
}
