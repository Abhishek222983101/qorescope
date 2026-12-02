import { handle } from "@/lib/api";
import { getHealth } from "@/lib/data";
import { problem } from "@/lib/problem";

/** Freshness of the indexer's copy of the chain. ok is false once the last good run is over 30 minutes old. */
export async function GET(req: Request) {
  return handle(req, { cache: "no-store" }, async () => {
    const h = await getHealth();
    if (!h) return problem(503, "data-unavailable", "Database is unreachable");
    return h;
  });
}
