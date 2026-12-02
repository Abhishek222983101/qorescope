import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export interface BatchInfo {
  rollupExists: boolean;
  batchExists: boolean;
  anchored: boolean | null;
  status: string | null;
  /** Number of batches the rollup has posted (decides whether its anchor history is readable). */
  rollupBatchCount: number;
}

/** What we know about a batch without touching the chain. Lets the API answer "never anchored" instantly. */
export async function batchInfo(db: Executor, rollupId: string, batch: number): Promise<BatchInfo> {
  const res = await db.execute(sql`
    select r.batch_count, b.status, b.anchored
    from rollups r left join batches b on b.rollup_id = r.id and b.batch_index = ${batch}::int
    where r.id = ${rollupId}`);
  const x = (res.rows as Record<string, unknown>[])[0];
  if (!x) return { rollupExists: false, batchExists: false, anchored: null, status: null, rollupBatchCount: 0 };
  return {
    rollupExists: true,
    batchExists: x.status !== null && x.status !== undefined,
    anchored: (x.anchored as boolean | null) ?? null,
    status: (x.status as string | null) ?? null,
    rollupBatchCount: Number(x.batch_count),
  };
}

export interface StoredReceipt {
  receipt: unknown;
  receiptHash: string | null;
  valid: boolean;
  mode: string | null;
  checks: Record<string, boolean> | null;
  error: string | null;
  checkedAt: number;
}

export async function storedReceipt(db: Executor, rollupId: string, batch: number): Promise<StoredReceipt | null> {
  const res = await db.execute(sql`
    select receipt, receipt_hash, valid, mode, checks, error, extract(epoch from checked_at)::bigint at
    from receipts where rollup_id = ${rollupId} and batch_index = ${batch}::int`);
  const x = (res.rows as Record<string, unknown>[])[0];
  if (!x) return null;
  return { receipt: x.receipt, receiptHash: (x.receipt_hash as string | null) ?? null, valid: x.valid === true, mode: (x.mode as string | null) ?? null, checks: (x.checks as Record<string, boolean> | null) ?? null, error: (x.error as string | null) ?? null, checkedAt: Number(x.at) };
}

export async function saveReceipt(db: Executor, r: { rollupId: string; batch: number; receipt: unknown; receiptHash: string | null; valid: boolean; mode: string | null; checks: unknown; error: string | null }): Promise<void> {
  await db.execute(sql`
    insert into receipts (rollup_id, batch_index, receipt, receipt_hash, valid, mode, checks, error, rdk_version, checked_at)
    values (${r.rollupId}, ${r.batch}::int, ${JSON.stringify(r.receipt)}::jsonb, ${r.receiptHash}, ${r.valid}, ${r.mode}, ${JSON.stringify(r.checks)}::jsonb, ${r.error}, '0.9.0', now())
    on conflict (rollup_id, batch_index) do update set receipt = excluded.receipt, receipt_hash = excluded.receipt_hash, valid = excluded.valid,
      mode = excluded.mode, checks = excluded.checks, error = excluded.error, checked_at = now()`);
}
