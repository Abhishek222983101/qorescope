import { handle, ROLLUP_ID } from "@/lib/api";
import { getRollup } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, {}, async () => {
    if (!ROLLUP_ID.test(id)) return problem(400, "bad-rollup-id", "Not a valid rollup id", "Rollup ids use lowercase letters, digits and hyphens.");
    const d = await getRollup(id);
    if (!d) return problem(404, "rollup-not-found", "No such rollup", `Qorescope does not track a rollup called "${id}".`);
    return d;
  });
}
