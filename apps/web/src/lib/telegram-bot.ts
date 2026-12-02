import { HELP, SITE } from "@qorescope/core";

/** What the bot needs from the outside world, so its behaviour can be tested without Telegram or a database. */
export interface BotDeps {
  redeem(code: string, chatId: number): Promise<string | null>;
  addressFor(chatId: number): Promise<string | null>;
  watched(address: string): Promise<{ rollupId: string; stage: string; grade: string | null }[]>;
  unlink(chatId: number): Promise<boolean>;
  send(chatId: number, text: string): Promise<void>;
}

interface Update {
  message?: { chat?: { id?: number; type?: string }; text?: string };
}

const CODE = /^[A-Za-z0-9_-]{16,64}$/;

/** One Telegram update in, at most one reply out. Anything unexpected is ignored: Telegram retries a failing webhook. */
export async function handleUpdate(u: Update, d: BotDeps): Promise<{ handled: boolean; reply?: string }> {
  const chat = u.message?.chat;
  const text = u.message?.text?.trim();
  if (!chat || typeof chat.id !== "number" || chat.type !== "private" || !text) return { handled: false };
  const reply = async (t: string) => {
    await d.send(chat.id!, t);
    return { handled: true, reply: t };
  };
  const [cmdRaw, ...rest] = text.split(/\s+/);
  const cmd = cmdRaw!.toLowerCase().replace(/@\w+$/, "");

  if (cmd === "/start") {
    const code = rest[0];
    if (!code) return reply(HELP);
    if (!CODE.test(code)) return reply(`That link is not valid. Open ${SITE}/watchlist and press "Connect Telegram" to get a new one.`);
    const address = await d.redeem(code, chat.id);
    if (!address) return reply(`That link expired or was already used. Open ${SITE}/watchlist and press "Connect Telegram" to get a new one.`);
    const n = (await d.watched(address)).length;
    return reply(`Connected to ${address.slice(0, 10)}…${address.slice(-5)}.\n${n === 0 ? `You are not watching any rollup yet. Star some at ${SITE}/rollups.` : `I will message you when any of your ${n} watched rollup${n === 1 ? "" : "s"} changes stage or grade, or when a fraud challenge is upheld against one.`}\n\n/list shows what you watch, /stop turns alerts off.`);
  }
  if (cmd === "/list") {
    const address = await d.addressFor(chat.id);
    if (!address) return reply(`This chat is not connected. Sign in at ${SITE}/watchlist and press "Connect Telegram".`);
    const w = await d.watched(address);
    if (w.length === 0) return reply(`You are not watching any rollup yet. Star some at ${SITE}/rollups.`);
    return reply(`You watch ${w.length} rollup${w.length === 1 ? "" : "s"}:\n${w.map((x) => `• ${x.rollupId}: ${x.stage === "review" ? "under review" : `Stage ${x.stage}`}, ${x.grade ?? "no grade"}`).join("\n")}\n${SITE}/watchlist`);
  }
  if (cmd === "/stop") {
    const had = await d.unlink(chat.id);
    return reply(had ? `Alerts are off. Your watchlist is kept. Connect again any time at ${SITE}/watchlist.` : "This chat was not connected, so there is nothing to turn off.");
  }
  if (cmd === "/help") return reply(HELP);
  return reply("I only understand /list, /stop and /help. Send /help for how this works.");
}
