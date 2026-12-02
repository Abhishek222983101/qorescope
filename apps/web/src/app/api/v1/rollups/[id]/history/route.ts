import { handle, ROLLUP_ID } from "@/lib/api";
import { getHistory } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, {}, async () => {
    if (!ROLLUP_ID.test(id)) return problem(400, "bad-rollup-id", "Not a valid rollup id");
    const h = await getHistory(id);
    if (!h) return problem(503, "data-unavailable", "Data is briefly unavailable");
    return { rollupId: id, methodVersion: "m1", history: h };
  });
}
