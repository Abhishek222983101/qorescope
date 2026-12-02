import { z } from "zod";
import { handle } from "@/lib/api";
import { readJson } from "@/lib/body";
import { problem } from "@/lib/problem";
import { acceptFee, isUuid } from "@/lib/verdicts";

/** Relaying waits for the EVM receipt, so give it room. */
export const maxDuration = 60;

/** Step 3: the fee transaction is checked on chain, then the relayer publishes. Safe to repeat with the same hash. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, { policy: "verdictFee", cache: "no-store", key: "fee" }, async () => {
    if (!isUuid(id)) return problem(400, "bad-id", "Not a valid draft id");
    const json = await readJson(req);
    if (json instanceof Response) return json;
    const p = z.object({ txHash: z.string().regex(/^[0-9a-fA-F]{64}$/) }).strict().safeParse(json);
    if (!p.success) return problem(400, "bad-tx-hash", "Expected a 64-character transaction hash");
    return acceptFee(id, p.data.txHash);
  });
}
