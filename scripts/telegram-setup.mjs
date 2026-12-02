// One-time (and idempotent) setup of the Telegram bot: webhook, commands and description.
//   node scripts/telegram-setup.mjs https://qorescope.vercel.app
// Reads the token and webhook secret from $QS_KEYS_DIR (default ~/.config/qorescope), never prints them.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const site = (process.argv[2] ?? "https://qorescope.vercel.app").replace(/\/$/, "");
const dir = process.env.QS_KEYS_DIR ?? join(homedir(), ".config", "qorescope");
const token = readFileSync(join(dir, "telegram-bot-token"), "utf8").trim();
const secret = readFileSync(join(dir, "telegram-webhook-secret"), "utf8").trim();

async function call(method, body) {
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const j = await r.json();
  console.log(`${method}: ${j.ok ? "ok" : `FAILED ${j.error_code} ${j.description}`}`);
  return j;
}

await call("setWebhook", { url: `${site}/api/internal/telegram/webhook`, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true, max_connections: 10 });
await call("setMyCommands", { commands: [{ command: "list", description: "Rollups you watch" }, { command: "stop", description: "Turn alerts off" }, { command: "help", description: "How this works" }] });
await call("setMyShortDescription", { short_description: "Alerts when a QoreChain rollup you watch changes stage or grade, or fraud is proven." });
await call("setMyDescription", { description: "Qorescope is the independent risk monitor for QoreChain rollups. Sign in with QoreX at qorescope.vercel.app/watchlist, star rollups, press Connect Telegram, and this bot tells you when one changes stage or grade or the chain upholds a fraud challenge against it." });
const info = await (await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`)).json();
const w = info.result ?? {};
console.log(JSON.stringify({ url: w.url, pending: w.pending_update_count, lastError: w.last_error_message ?? null, allowed: w.allowed_updates }));
