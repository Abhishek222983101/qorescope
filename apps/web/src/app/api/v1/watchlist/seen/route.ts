import { db, markWatchSeen } from "@qorescope/db";
import { handle } from "@/lib/api";
import { sameOrigin } from "@/lib/auth-logic";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

/** "I have looked at the current ratings": clears the changed flags. */
export async function POST(req: Request) {
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "wl-seen" }, async () => {
    if (!sameOrigin(req.headers.get("origin"), new URL(req.url).host)) return problem(403, "bad-origin", "Cross-site request refused");
    const address = await sessionAddress(req);
    if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use your watchlist");
    return { cleared: await markWatchSeen(db() as never, address) };
  });
}
