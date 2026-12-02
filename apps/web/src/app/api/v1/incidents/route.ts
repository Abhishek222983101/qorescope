import { handle, ROLLUP_ID } from "@/lib/api";
import { getIncidents } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request) {
  return handle(req, {}, async () => {
    const u = new URL(req.url);
    const rollup = u.searchParams.get("rollup");
    const limit = Number(u.searchParams.get("limit") ?? 50);
    if ((rollup !== null && !ROLLUP_ID.test(rollup)) || !Number.isInteger(limit) || limit < 1 || limit > 200) {
      return problem(400, "bad-query", "Invalid rollup or limit", "rollup is a rollup id; limit is 1 to 200.");
    }
    const rows = await getIncidents(rollup, limit);
    if (!rows) return problem(503, "data-unavailable", "Data is briefly unavailable");
    return { incidents: rows };
  });
}
