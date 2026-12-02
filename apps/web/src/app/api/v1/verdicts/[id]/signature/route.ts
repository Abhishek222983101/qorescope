import { handle } from "@/lib/api";
import { readJson } from "@/lib/body";
import { problem } from "@/lib/problem";
import { acceptSignature, isUuid } from "@/lib/verdicts";

export const maxDuration = 30;

/** Step 2: the QoreX signature is verified against the key registered on chain, before anyone pays. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, { policy: "verdictSignature", cache: "no-store", key: "sig" }, async () => {
    if (!isUuid(id)) return problem(400, "bad-id", "Not a valid draft id");
    const json = await readJson(req);
    if (json instanceof Response) return json;
    return acceptSignature(id, json);
  });
}
