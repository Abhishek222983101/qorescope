import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export const WATCHLIST_MAX = 50;

/** Stores a sign-in nonce for an address. Old rows are swept on the way (cheap: the table stays tiny). */
export async function createNonce(db: Executor, nonce: string, address: string, expiresAt: Date): Promise<void> {
  await db.execute(sql`delete from auth_nonces where expires_at < now() - interval '1 day'`);
  await db.execute(sql`insert into auth_nonces (nonce, address, expires_at) values (${nonce}, ${address}, ${expiresAt.toISOString()})`);
}

/** Spends a nonce exactly once: true only if it exists for this address, is unused and unexpired. Atomic. */
export async function consumeNonce(db: Executor, nonce: string, address: string): Promise<boolean> {
  const res = await db.execute(sql`update auth_nonces set used_at = now() where nonce = ${nonce} and address = ${address} and used_at is null and expires_at > now() returning nonce`);
  return res.rows.length === 1;
}

export interface WatchRow {
  rollupId: string;
  stage: string;
  grade: string | null;
  score: number;
  /** The rating the person last looked at; null if it was never recorded. */
  seen: { stage: string; grade: string | null; score: number } | null;
  changed: boolean;
  since: number;
}

export async function watchlistFor(db: Executor, address: string): Promise<WatchRow[]> {
  const res = await db.execute(sql`
    select w.rollup_id, c.id cur_id, c.stage, c.grade, c.score, w.last_seen_rating_id seen_id, p.stage p_stage, p.grade p_grade, p.score p_score,
           extract(epoch from w.created_at)::bigint since
    from watchlist w
    join current_ratings c on c.rollup_id = w.rollup_id
    left join ratings p on p.id = w.last_seen_rating_id
    where w.address = ${address}
    order by w.created_at, w.rollup_id`);
  return (res.rows as Record<string, unknown>[]).map((x) => {
    const seen = x.p_stage ? { stage: String(x.p_stage), grade: (x.p_grade as string | null) ?? null, score: Number(x.p_score) } : null;
    const curChanged = x.seen_id !== null && Number(x.cur_id) !== Number(x.seen_id) && (seen === null || seen.stage !== x.stage || seen.grade !== x.grade || seen.score !== Number(x.score));
    return { rollupId: String(x.rollup_id), stage: String(x.stage), grade: (x.grade as string | null) ?? null, score: Number(x.score), seen, changed: curChanged, since: Number(x.since) };
  });
}

export type AddWatch = "added" | "exists" | "full" | "no-rollup";

/** Adds a rollup to the list at its current rating, so "changed" means changed after this moment. */
export async function addWatch(db: Executor, address: string, rollupId: string, max = WATCHLIST_MAX): Promise<AddWatch> {
  const cur = await db.execute(sql`select id from current_ratings where rollup_id = ${rollupId}`);
  if (cur.rows.length === 0) return "no-rollup";
  const curId = Number((cur.rows[0] as { id: unknown }).id);
  const has = await db.execute(sql`select 1 from watchlist where address = ${address} and rollup_id = ${rollupId}`);
  if (has.rows.length > 0) return "exists";
  const res = await db.execute(sql`
    insert into watchlist (address, rollup_id, last_seen_rating_id)
    select ${address}, ${rollupId}, ${curId} where (select count(*) from watchlist where address = ${address}) < ${max}
    on conflict do nothing returning rollup_id`);
  return res.rows.length === 1 ? "added" : "full";
}

export async function removeWatch(db: Executor, address: string, rollupId: string): Promise<boolean> {
  const res = await db.execute(sql`delete from watchlist where address = ${address} and rollup_id = ${rollupId} returning rollup_id`);
  return res.rows.length === 1;
}

/** "I have seen the current ratings": clears every changed flag for this person. */
export async function markWatchSeen(db: Executor, address: string): Promise<number> {
  const res = await db.execute(sql`update watchlist w set last_seen_rating_id = c.id from current_ratings c where c.rollup_id = w.rollup_id and w.address = ${address} and w.last_seen_rating_id is distinct from c.id returning w.rollup_id`);
  return res.rows.length;
}
