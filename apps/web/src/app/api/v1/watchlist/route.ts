import { db, watchlistFor } from "@qorescope/db";
import { handle } from "@/lib/api";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

export async function GET(req: Request) {
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "wl" }, async () => {
    const address = await sessionAddress(req);
    if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use your watchlist");
    const items = await watchlistFor(db() as never, address);
    return { items, changed: items.filter((i) => i.changed).length };
  });
}
