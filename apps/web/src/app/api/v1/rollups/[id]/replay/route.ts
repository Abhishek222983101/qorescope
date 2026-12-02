import { handle, ROLLUP_ID } from "@/lib/api";
import { getReplay } from "@/lib/data";
import { problem } from "@/lib/problem";

/** Independent re-execution of a rollup's batches: our replay of the posted inputs against the roots the chain recorded. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, {}, async () => {
    if (!ROLLUP_ID.test(id)) return problem(400, "bad-rollup-id", "Not a valid rollup id", "Rollup ids use lowercase letters, digits and hyphens.");
    const r = await getReplay(id);
    if (!r) return problem(503, "data-unavailable", "Data is briefly unavailable", "Try again in a moment.");
    return { rollupId: id, method: "Replay from an empty ledger with the RDK's qledger-v1 rules; entries read back from the posting transactions and checked against the chain's inbox accumulator.", ...r };
  });
}
