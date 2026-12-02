import { handle, ROLLUP_ID } from "@/lib/api";
import { getBatches } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  return handle(req, {}, async () => {
    if (!ROLLUP_ID.test(id)) return problem(400, "bad-rollup-id", "Not a valid rollup id");
    const u = new URL(req.url);
    const c = u.searchParams.get("cursor");
    const l = u.searchParams.get("limit");
    const cursor = c === null ? null : Number(c);
    const limit = l === null ? 50 : Number(l);
    if ((cursor !== null && (!Number.isInteger(cursor) || cursor < 0 || cursor > 1e9)) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return problem(400, "bad-query", "Invalid cursor or limit", "cursor is a batch index (integer); limit is 1 to 100.");
    }
    const page = await getBatches(id, cursor, limit);
    if (!page) return problem(503, "data-unavailable", "Data is briefly unavailable");
    return page;
  });
}
