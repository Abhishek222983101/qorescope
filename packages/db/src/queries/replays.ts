import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export type ReplayStatus = "match" | "diff" | "unavailable";

export interface ReplayWrite {
  rollupId: string;
  batchIndex: number;
  status: ReplayStatus;
  entries: number | null;
  computedStateRoot: string | null;
  computedWithdrawalsRoot: string | null;
  reason: string | null;
}

export async function upsertReplay(db: Executor, r: ReplayWrite): Promise<void> {
  await db.execute(sql`
    insert into replays (rollup_id, batch_index, status, entries, computed_state_root, computed_withdrawals_root, reason, checked_at)
    values (${r.rollupId}, ${r.batchIndex}, ${r.status}, ${r.entries}, ${r.computedStateRoot}, ${r.computedWithdrawalsRoot}, ${r.reason}, now())
    on conflict (rollup_id, batch_index) do update set status = excluded.status, entries = excluded.entries, computed_state_root = excluded.computed_state_root,
      computed_withdrawals_root = excluded.computed_withdrawals_root, reason = excluded.reason, checked_at = now()`);
}

export interface ReplaySummary {
  rollupId: string;
  match: number;
  diff: number;
  unavailable: number;
  /** Batches of this rollup that are not in `replays` at all. */
  notAttempted: number;
  checkedAt: number | null;
}

/** Per-rollup totals: how many batches were re-executed and matched, differed, or could not be replayed. */
export async function replaySummaries(db: Executor): Promise<ReplaySummary[]> {
  const res = await db.execute(sql`
    select b.rollup_id,
           count(*) filter (where r.status = 'match')::int match,
           count(*) filter (where r.status = 'diff')::int diff,
           count(*) filter (where r.status = 'unavailable')::int unavailable,
           count(*) filter (where r.status is null)::int not_attempted,
           extract(epoch from max(r.checked_at))::bigint checked
    from batches b left join replays r on r.rollup_id = b.rollup_id and r.batch_index = b.batch_index
    group by b.rollup_id order by b.rollup_id`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({ rollupId: String(x.rollup_id), match: Number(x.match), diff: Number(x.diff), unavailable: Number(x.unavailable), notAttempted: Number(x.not_attempted), checkedAt: x.checked === null ? null : Number(x.checked) }));
}

/** Batch indexes already replayed to a match, so an unchanged rollup is not replayed again. */
export async function matchedCount(db: Executor, rollupId: string): Promise<number> {
  const res = await db.execute(sql`select count(*)::int n from replays where rollup_id = ${rollupId} and status = 'match'`);
  return Number((res.rows[0] as { n: number }).n);
}

export interface ReplayRow {
  batchIndex: number;
  status: string;
  entries: number | null;
  computedStateRoot: string | null;
  computedWithdrawalsRoot: string | null;
  reason: string | null;
  checkedAt: number;
}

export async function replaysFor(db: Executor, rollupId: string): Promise<ReplayRow[]> {
  const res = await db.execute(sql`select batch_index, status, entries, computed_state_root, computed_withdrawals_root, reason, extract(epoch from checked_at)::bigint checked from replays where rollup_id = ${rollupId} order by batch_index`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({ batchIndex: Number(x.batch_index), status: String(x.status), entries: x.entries === null ? null : Number(x.entries), computedStateRoot: (x.computed_state_root as string | null) ?? null, computedWithdrawalsRoot: (x.computed_withdrawals_root as string | null) ?? null, reason: (x.reason as string | null) ?? null, checkedAt: Number(x.checked) }));
}
