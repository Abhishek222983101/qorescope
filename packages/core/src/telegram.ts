/** Telegram: message texts and a minimal sender. Pure apart from `sendMessage`, which takes the API base so tests can point at a fake. */

export const SITE = "https://qorescope.vercel.app";
export const EXPLORER_TX = "https://dashboard.qorechain.io/explorer/tx/";

const stageName = (s: string) => (s === "review" ? "Under review" : `Stage ${s}`);
const grade = (g: string | null) => g ?? "no grade";
const label = (x: { stage: string; grade: string | null }) => `${stageName(x.stage)} · ${grade(x.grade)}`;

/** Whole QOR from a micro-QOR amount, with up to two decimals, by integer arithmetic (no float rounding). */
export function qor(uqor: string | null): string {
  if (uqor === null || !/^\d+$/.test(uqor)) return "an unknown amount of";
  const v = BigInt(uqor);
  const whole = v / 1_000_000n;
  const cents = ((v % 1_000_000n) * 100n) / 1_000_000n;
  return cents === 0n ? whole.toLocaleString("en-US") : `${whole.toLocaleString("en-US")}.${cents.toString().padStart(2, "0")}`;
}

export function spanText(sec: number | null): string {
  if (sec === null) return "an unknown time";
  if (sec === 0) return "the same transaction";
  if (sec < 90) return `${sec} s`;
  if (sec < 5400) return `${Math.round(sec / 60)} min`;
  return `${Math.round(sec / 3600)} h`;
}

const shortAddr = (a: string) => (a.length > 18 ? `${a.slice(0, 10)}…${a.slice(-5)}` : a);

export interface RatingChange {
  rollupId: string;
  from: { stage: string; grade: string | null };
  to: { stage: string; grade: string | null };
}
export interface IncidentInfo {
  rollupId: string;
  batchIndex: number | null;
  challenger: string;
  incidentKind: string;
  txHash: string;
  slashedUqor: string | null;
  secondsToCatch: number | null;
}

export function ratingText(e: RatingChange): string {
  const worse = ["review", "0", "1", "2"].indexOf(e.to.stage) < ["review", "0", "1", "2"].indexOf(e.from.stage);
  return `Qorescope: ${e.rollupId} ${worse ? "dropped" : "moved"}.\n${label(e.from)} → ${label(e.to)}\nSee why: ${SITE}/rollups/${e.rollupId}`;
}

export function incidentText(e: IncidentInfo): string {
  const who = e.incidentKind === "independent" ? `an outside watcher (${shortAddr(e.challenger)})` : e.incidentKind === "drill" ? "the operator, in a drill" : `the operator (${shortAddr(e.challenger)})`;
  return `Qorescope: fraud proven on ${e.rollupId}${e.batchIndex === null ? "" : `, batch ${e.batchIndex}`}.\nCaught by ${who} in ${spanText(e.secondsToCatch)}; ${qor(e.slashedUqor)} QOR slashed.\nTransaction: ${EXPLORER_TX}${e.txHash}\nRollup: ${SITE}/rollups/${e.rollupId}`;
}

export const HELP = `Qorescope alerts tell you when a rollup you watch changes stage or grade, or when the chain upholds a fraud challenge against it.

1. Sign in with QoreX at ${SITE}/watchlist and star rollups.
2. Press "Connect Telegram" there and open the link it gives you.

Commands: /list shows what you watch, /stop turns alerts off, /help shows this.`;

export interface SendResult {
  ok: boolean;
  /** Telegram's reason, never the token. */
  error?: string;
  /** True when the chat blocked the bot or is gone: stop sending to it. */
  gone?: boolean;
}

/** Sends a plain-text message. The token is only ever put in the request URL; it is never returned or logged. */
export async function sendMessage(token: string, chatId: number, text: string, base = process.env.TELEGRAM_API_BASE ?? "https://api.telegram.org"): Promise<SendResult> {
  try {
    const r = await fetch(`${base}/bot${token}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(15_000) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; description?: string; error_code?: number };
    if (j.ok) return { ok: true };
    return { ok: false, error: `${j.error_code ?? r.status} ${j.description ?? ""}`.trim().slice(0, 160), gone: j.error_code === 403 || /chat not found/i.test(j.description ?? "") };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.replace(token, "[token]").slice(0, 160) : "network error" };
  }
}
