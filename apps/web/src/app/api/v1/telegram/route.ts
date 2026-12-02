import { db, linkedChat, unlinkAddress } from "@qorescope/db";
import { handle } from "@/lib/api";
import { sameOrigin } from "@/lib/auth-logic";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

/** Is Telegram alerting set up for the signed-in person, and is the bot available at all on this deployment? */
export async function GET(req: Request) {
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "tg" }, async () => {
    const address = await sessionAddress(req);
    if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use alerts");
    const bot = process.env.TELEGRAM_BOT_USERNAME ?? null;
    const enabled = Boolean(bot && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_WEBHOOK_SECRET);
    return { enabled, bot: enabled ? bot : null, linked: enabled ? (await linkedChat(db() as never, address)) !== null : false };
  });
}

export async function DELETE(req: Request) {
  return handle(req, { policy: "watchlist", cache: "private, no-store", key: "tg-del" }, async () => {
    if (!sameOrigin(req.headers.get("origin"), new URL(req.url).host)) return problem(403, "bad-origin", "Cross-site request refused");
    const address = await sessionAddress(req);
    if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use alerts");
    return { unlinked: await unlinkAddress(db() as never, address) };
  });
}
