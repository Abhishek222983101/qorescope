import { handle } from "@/lib/api";
import { getWatchers } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request) {
  return handle(req, {}, async () => {
    const rows = await getWatchers();
    if (!rows) return problem(503, "data-unavailable", "Data is briefly unavailable");
    return { watchers: rows };
  });
}
