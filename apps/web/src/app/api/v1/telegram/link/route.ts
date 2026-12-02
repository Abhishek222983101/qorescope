import { randomBytes } from "node:crypto";
import { createLinkCode, db } from "@qorescope/db";
import { handle } from "@/lib/api";
import { sameOrigin } from "@/lib/auth-logic";
import { problem } from "@/lib/problem";
import { sessionAddress } from "@/lib/session";

/** A single-use link that opens the bot in Telegram and connects that chat to the signed-in address. Valid for 10 minutes. */
export async function POST(req: Request) {
  return handle(req, { policy: "auth", cache: "private, no-store", key: "tg-link" }, async () => {
    if (!sameOrigin(req.headers.get("origin"), new URL(req.url).host)) return problem(403, "bad-origin", "Cross-site request refused");
    const address = await sessionAddress(req);
    if (!address) return problem(401, "not-signed-in", "Sign in with QoreX to use alerts");
    const bot = process.env.TELEGRAM_BOT_USERNAME;
    if (!bot || !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_WEBHOOK_SECRET) return problem(503, "alerts-unavailable", "Telegram alerts are not switched on here", "The bot is not configured on this deployment.");
    const code = randomBytes(18).toString("base64url");
    const { expiresAt } = await createLinkCode(db() as never, address, code);
    return { url: `https://t.me/${bot}?start=${code}`, expiresAt };
  });
}
