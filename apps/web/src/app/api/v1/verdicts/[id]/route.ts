import { db, getVerdict } from "@qorescope/db";
import { handle } from "@/lib/api";
import { problem } from "@/lib/problem";
import { isUuid, publicVerdict } from "@/lib/verdicts";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, { cache: "no-store" }, async () => {
    if (!isUuid(id)) return problem(400, "bad-id", "Not a valid verdict id");
    const v = await getVerdict(db() as never, id);
    return v ? publicVerdict(v) : problem(404, "verdict-not-found", "No such verdict");
  });
}
