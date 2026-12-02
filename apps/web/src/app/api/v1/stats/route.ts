import { handle } from "@/lib/api";
import { getStats } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request) {
  return handle(req, {}, async () => {
    const s = await getStats();
    if (!s) return problem(503, "data-unavailable", "Data is briefly unavailable");
    return s;
  });
}
