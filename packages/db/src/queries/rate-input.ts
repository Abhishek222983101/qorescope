import type { RateInput } from "@qorescope/core/method";
import { sql } from "drizzle-orm";

/** Anything with drizzle's `execute` (HTTP db, pool db, or a transaction). */
export interface Executor {
  execute: (q: ReturnType<typeof sql>) => Promise<{ rows: unknown[] }>;
}

interface Row {
  id: string;
  settlement_mode: string;
  proof_system: string | null;
  execution_vm: string | null;
  has_verification_key: boolean | null;
  sequencing: string | null;
  da_backend: string | null;
  privacy: string;
  status: string;
  challenge_window_sec: number | null;
  members: string[] | null;
  deposit_pool: string | null;
  batch_count: number;
  age_h: string | number | null;
  submitters30d: number;
  anchored_recent: number;
  window_batches: number;
  receipt_index: number | null;
  receipt_valid: boolean | null;
  receipt_error: string | null;
  creator_pqc_registered: boolean | null;
  creator_pqc_proven: boolean | null;
  creator_kem: boolean | null;
  upheld: number;
  independent: number;
  operator: number;
  drill: number;
  distinct_ind: number;
  ind30: number;
  upheld7: number;
  median_catch: number | null;
  withdrawals_paid: number;
}

/** One RateInput per rollup, assembled in one query from what the indexer stored. `asOf` makes ages and windows deterministic. */
export async function loadRateInputs(db: Executor, asOf: Date = new Date(), onlyId?: string): Promise<RateInput[]> {
  const at = asOf.toISOString();
  const res = await db.execute(sql`
    with ranked as (
      select rollup_id, batch_index, anchored, row_number() over (partition by rollup_id order by batch_index desc) rn from batches
    ),
    win as (
      select rollup_id, (count(*) filter (where anchored is true))::int anchored_recent, count(*)::int window_batches
      from ranked where rn <= 50 group by rollup_id
    ),
    newest as (
      select distinct on (rollup_id) rollup_id, batch_index from batches
      where anchored is true and status <> 'rejected' order by rollup_id, batch_index desc
    ),
    sub30 as (
      select rollup_id, count(distinct sender)::int n from submissions where time > ${at}::timestamptz - interval '30 days' group by rollup_id
    ),
    inc as (
      select rollup_id,
        count(*)::int upheld,
        (count(*) filter (where challenger_kind = 'independent'))::int independent,
        (count(*) filter (where challenger_kind = 'operator'))::int operator,
        (count(*) filter (where challenger_kind = 'drill'))::int drill,
        (count(distinct challenger) filter (where challenger_kind = 'independent'))::int distinct_ind,
        (count(*) filter (where challenger_kind = 'independent' and time > ${at}::timestamptz - interval '30 days'))::int ind30,
        (count(*) filter (where time > ${at}::timestamptz - interval '7 days'))::int upheld7,
        (percentile_cont(0.5) within group (order by seconds_to_catch) filter (where challenger_kind = 'independent'))::int median_catch
      from incidents group by rollup_id
    ),
    wd as (select rollup_id, count(*)::int n from withdrawals group by rollup_id)
    select r.id, r.settlement_mode, r.proof_system, r.execution_vm, r.has_verification_key, r.sequencing, r.da_backend, r.privacy,
           r.status, r.challenge_window_sec, r.members, r.deposit_pool::text deposit_pool, r.batch_count,
           extract(epoch from (${at}::timestamptz - r.last_batch_time)) / 3600 age_h,
           coalesce(s.n, 0) submitters30d,
           coalesce(w.anchored_recent, 0) anchored_recent, coalesce(w.window_batches, 0) window_batches,
           n.batch_index receipt_index, rc.valid receipt_valid, rc.error receipt_error,
           r.creator_pqc_registered, r.creator_pqc_proven, r.creator_kem,
           coalesce(i.upheld, 0) upheld, coalesce(i.independent, 0) independent, coalesce(i.operator, 0) operator, coalesce(i.drill, 0) drill,
           coalesce(i.distinct_ind, 0) distinct_ind, coalesce(i.ind30, 0) ind30, coalesce(i.upheld7, 0) upheld7, i.median_catch,
           coalesce(d.n, 0) withdrawals_paid
    from rollups r
    left join win w on w.rollup_id = r.id
    left join newest n on n.rollup_id = r.id
    left join receipts rc on rc.rollup_id = n.rollup_id and rc.batch_index = n.batch_index
    left join sub30 s on s.rollup_id = r.id
    left join inc i on i.rollup_id = r.id
    left join wd d on d.rollup_id = r.id
    where ${onlyId ?? null}::text is null or r.id = ${onlyId ?? null}::text
    order by r.id`);
  return (res.rows as Row[]).map((r) => ({
    rollupId: r.id,
    settlement: r.settlement_mode,
    proofSystem: r.proof_system,
    executionVm: r.execution_vm,
    hasVerificationKey: r.has_verification_key === true,
    sequencing: r.sequencing,
    da: r.da_backend,
    privacy: r.privacy ?? "",
    status: r.status,
    challengeWindowSec: r.challenge_window_sec,
    members: Array.isArray(r.members) ? r.members : [],
    depositPoolUqor: r.deposit_pool ?? "0",
    batchCount: r.batch_count,
    lastBatchAgeH: r.age_h === null ? null : Number(r.age_h),
    submitters30d: r.submitters30d,
    anchoredRecent: r.anchored_recent,
    windowBatches: r.window_batches,
    receipt: r.receipt_index === null || r.receipt_valid === null ? null : { batchIndex: r.receipt_index, valid: r.receipt_valid, error: r.receipt_error },
    creatorPqc: r.creator_pqc_registered === null ? null : { registered: r.creator_pqc_registered === true, possessionProven: r.creator_pqc_proven === true },
    creatorKem: r.creator_kem === true,
    incidents: {
      upheld: r.upheld,
      independent: r.independent,
      operator: r.operator,
      drill: r.drill,
      distinctIndependentChallengers: r.distinct_ind,
      independentLast30d: r.ind30,
      upheldLast7d: r.upheld7,
      medianCatchSec: r.median_catch,
    },
    withdrawalsPaid: r.withdrawals_paid,
    asOf: at,
  }));
}
