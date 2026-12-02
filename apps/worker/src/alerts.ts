/**
 * Sends Telegram alerts for events on each linked person's watchlist.
 *   pnpm --filter @qorescope/worker alerts        (also runs at the end of every indexer run)
 * Needs TELEGRAM_BOT_TOKEN; without it nothing is sent and the events stay pending. At most once per (chat, event): an event is
 * claimed in `alert_log` before it is sent and released again if Telegram refuses, so a retry is possible and a duplicate is not.
 */
import { incidentText, ratingText, sendMessage, type SendResult } from "@qorescope/core";
import { claimAlert, pendingAlerts, releaseAlert, unlinkChat } from "@qorescope/db";

type Db = Parameters<typeof pendingAlerts>[0];

/** The database calls the sender makes, injectable so its behaviour can be tested without a database. */
export interface AlertDeps {
  pendingAlerts: typeof pendingAlerts;
  claimAlert: typeof claimAlert;
  releaseAlert: typeof releaseAlert;
  unlinkChat: typeof unlinkChat;
}
const REAL: AlertDeps = { pendingAlerts, claimAlert, releaseAlert, unlinkChat };

export async function dispatchAlerts(db: Db, token: string | undefined, send: (token: string, chatId: number, text: string) => Promise<SendResult> = (t, c, x) => sendMessage(t, c, x), deps: AlertDeps = REAL): Promise<{ pending: number; sent: number; failed: number; unlinked: number }> {
  const pending = await deps.pendingAlerts(db);
  const out = { pending: pending.length, sent: 0, failed: 0, unlinked: 0 };
  if (!token || pending.length === 0) return out;
  for (const a of pending) {
    if (!(await deps.claimAlert(db, a.chatId, a.event.key))) continue;
    const text = a.event.kind === "rating" ? ratingText({ rollupId: a.event.rollupId, from: a.event.from, to: a.event.to }) : incidentText(a.event);
    const r = await send(token, a.chatId, text);
    if (r.ok) {
      out.sent++;
    } else {
      out.failed++;
      console.error(JSON.stringify({ evt: "alert-failed", chat: a.chatId, event: a.event.key, error: r.error }));
      if (r.gone) {
        // The person blocked the bot or deleted the chat: stop trying. The claim stays so it is not retried against a new link.
        await deps.unlinkChat(db, a.chatId);
        out.unlinked++;
      } else {
        await deps.releaseAlert(db, a.chatId, a.event.key);
      }
    }
  }
  return out;
}

if (process.argv[1]?.endsWith("alerts.ts")) {
  const { pool } = await import("@qorescope/db");
  const p = pool();
  const r = await dispatchAlerts(p.db as never, process.env.TELEGRAM_BOT_TOKEN);
  console.log(JSON.stringify({ evt: "alerts", ...r, tokenConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN) }));
  await p.end();
}
