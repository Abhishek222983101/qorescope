import { addWatch, db, removeWatch, WATCHLIST_MAX } from "@qorescope/db";
import { handle } from "@/lib/api";
import { sameOrigin } from "@/lib/auth-logic";
import { ROLLUP_ID } from "@/lib/ids";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

async function guard(req: Request, rollupId: string): Promise<{ address: string } | Response> {
  if (!sameOrigin(req.headers.get("origin"), new URL(req.url).host)) return problem(403, "bad-origin", "Cross-site request refused");
  const address = await sessionAddress(req);
  if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use your watchlist");
  if (!ROLLUP_ID.test(rollupId)) return problem(400, "bad-rollup-id", "Not a valid rollup id");
  return { address };
}

export async function PUT(req: Request, ctx: { params: Promise<{ rollupId: string }> }) {
  const { rollupId } = await ctx.params;
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "wl-put" }, async () => {
    const g = await guard(req, rollupId);
    if (g instanceof Response) return g;
    const r = await addWatch(db() as never, g.address, rollupId);
    if (r === "no-rollup") return problem(404, "rollup-not-found", "No such rollup", `Qorescope does not track a rollup called "${rollupId}".`);
    if (r === "full") return problem(409, "watchlist-full", "Your watchlist is full", `You can watch up to ${WATCHLIST_MAX} rollups.`);
    return { rollupId, watching: true, already: r === "exists" };
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ rollupId: string }> }) {
  const { rollupId } = await ctx.params;
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "wl-del" }, async () => {
    const g = await guard(req, rollupId);
    if (g instanceof Response) return g;
    await removeWatch(db() as never, g.address, rollupId);
    return { rollupId, watching: false };
  });
}
