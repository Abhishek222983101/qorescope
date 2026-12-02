import { timingSafeEqual } from "node:crypto";
import { addressForChat, db, redeemLinkCode, unlinkChat, watchedFor } from "@qorescope/db";
import { sendMessage } from "@qorescope/core";
import { handleUpdate } from "@/lib/telegram-bot";

export const maxDuration = 30;

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Telegram calls this for every message to the bot. It is authenticated by the secret token Telegram echoes in a header
 * (set when the webhook is registered). Always answers 200 once authenticated, because Telegram retries anything else.
 */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!secret || !token) return new Response(JSON.stringify({ ok: false }), { status: 503, headers: { "content-type": "application/json" } });
  if (!same(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) return new Response(JSON.stringify({ ok: false }), { status: 401, headers: { "content-type": "application/json" } });
  if (Number(req.headers.get("content-length") ?? 0) > 64 * 1024) return Response.json({ ok: true });
  try {
    const update = await req.json();
    const d = db() as never;
    await handleUpdate(update, {
      redeem: (code, chatId) => redeemLinkCode(d, code, chatId),
      addressFor: (chatId) => addressForChat(d, chatId),
      watched: (address) => watchedFor(d, address),
      unlink: (chatId) => unlinkChat(d, chatId),
      send: async (chatId, text) => void (await sendMessage(token, chatId, text)),
    });
  } catch (e) {
    console.error(JSON.stringify({ evt: "telegram-webhook-error", error: e instanceof Error ? e.message.replace(token, "[token]").slice(0, 200) : "unknown" }));
  }
  return Response.json({ ok: true });
}
