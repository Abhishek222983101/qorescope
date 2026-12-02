import { handle } from "@/lib/api";
import { getVerdictFeed } from "@/lib/data";
import { ROLLUP_ID } from "@/lib/ids";
import { problem } from "@/lib/problem";

/** Published verdicts, newest first, with both transaction hashes. */
export async function GET(req: Request) {
  return handle(req, { cache: "public, s-maxage=15, stale-while-revalidate=60" }, async () => {
    const u = new URL(req.url);
    const rollup = u.searchParams.get("rollup");
    const before = u.searchParams.get("before");
    const limit = Number(u.searchParams.get("limit") ?? 30);
    if ((rollup !== null && !ROLLUP_ID.test(rollup)) || (before !== null && !/^\d{1,12}$/.test(before)) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return problem(400, "bad-query", "Invalid rollup, before or limit", "rollup is a rollup id; before is an epoch-seconds cursor; limit is 1 to 100.");
    }
    const f = await getVerdictFeed(rollup, before === null ? undefined : Number(before), limit);
    return f ? { items: f.items, next: f.next } : problem(503, "data-unavailable", "Data is briefly unavailable");
  });
}
