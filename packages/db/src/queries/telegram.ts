import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export const LINK_CODE_TTL_SEC = 600;

/** A fresh single-use code for a signed-in address; any older unused codes for it are dropped. */
export async function createLinkCode(db: Executor, address: string, code: string): Promise<{ expiresAt: number }> {
  await db.execute(sql`delete from telegram_codes where address = ${address} or expires_at < now() - interval '1 day'`);
  const r = await db.execute(sql`insert into telegram_codes (code, address, expires_at) values (${code}, ${address}, now() + make_interval(secs => ${LINK_CODE_TTL_SEC})) returning extract(epoch from expires_at)::bigint e`);
  return { expiresAt: Number((r.rows[0] as { e: number }).e) };
}

/** Spends a code and links the chat to its address. Atomic; null when the code is unknown, used or expired. */
export async function redeemLinkCode(db: Executor, code: string, chatId: number): Promise<string | null> {
  const r = await db.execute(sql`update telegram_codes set used_at = now() where code = ${code} and used_at is null and expires_at > now() returning address`);
  if (r.rows.length !== 1) return null;
  const address = String((r.rows[0] as { address: string }).address);
  await db.execute(sql`delete from telegram_links where address = ${address} or chat_id = ${chatId}`);
  await db.execute(sql`insert into telegram_links (chat_id, address) values (${chatId}, ${address})`);
  return address;
}

export async function linkedChat(db: Executor, address: string): Promise<{ chatId: number; linkedAt: number } | null> {
  const r = await db.execute(sql`select chat_id, extract(epoch from linked_at)::bigint at from telegram_links where address = ${address}`);
  const x = r.rows[0] as { chat_id: number; at: number } | undefined;
  return x ? { chatId: Number(x.chat_id), linkedAt: Number(x.at) } : null;
}

export async function addressForChat(db: Executor, chatId: number): Promise<string | null> {
  const r = await db.execute(sql`select address from telegram_links where chat_id = ${chatId}`);
  return r.rows[0] ? String((r.rows[0] as { address: string }).address) : null;
}

export async function unlinkAddress(db: Executor, address: string): Promise<boolean> {
  const r = await db.execute(sql`delete from telegram_links where address = ${address} returning chat_id`);
  return r.rows.length > 0;
}
export async function unlinkChat(db: Executor, chatId: number): Promise<boolean> {
  const r = await db.execute(sql`delete from telegram_links where chat_id = ${chatId} returning address`);
  return r.rows.length > 0;
}

/** What a linked chat is watching, for the bot's /list. */
export async function watchedFor(db: Executor, address: string): Promise<{ rollupId: string; stage: string; grade: string | null }[]> {
  const r = await db.execute(sql`select w.rollup_id, c.stage, c.grade from watchlist w join current_ratings c on c.rollup_id = w.rollup_id where w.address = ${address} order by w.rollup_id`);
  return (r.rows as Record<string, unknown>[]).map((x) => ({ rollupId: String(x.rollup_id), stage: String(x.stage), grade: (x.grade as string | null) ?? null }));
}
