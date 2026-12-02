/**
 * Read paths for the app pages and the public API (DATA-MODEL.md §5). Every page and route reads these, never the chain.
 * Times are epoch seconds; amounts are uqor strings. All SQL for reads lives here.
 */
import { sql } from "drizzle-orm";
import type { Executor } from "./rate-input";

export type Levels = Record<"sv" | "da" | "exit" | "seq" | "prop" | "pq", "green" | "yellow" | "red" | "none">;

export interface PetalDetail {
  id: string;
  level: "green" | "yellow" | "red" | "none";
  reason: string;
  inputs: { label: string; value: string; evidence: "VERIFIED" | "CHAIN" | "DERIVED" | "HEURISTIC"; source?: string }[];
  notes: string[];
}

export interface Track {
  batches: number;
  lastBatchAgeH: number | null;
  upheld: number;
  independent: number;
  drill: number;
  operator: number;
  withdrawalsPaid: number;
  medianCatchSec: number | null;
  anchoredRecent: number;
  windowBatches: number;
  fundsAtRisk?: string[];
}

export interface BoardRow {
  id: string;
  status: string;
  settlement: string;
  sequencing: string | null;
  stage: string;
  grade: string | null;
  score: number;
  levels: Levels;
  tvsUqor: string;
  batches: number;
  anchoredRecent: number;
  windowBatches: number;
  lastBatchAt: number | null;
  upheld: number;
  independent: number;
  withdrawalsPaid: number;
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

export async function boardRows(db: Executor): Promise<BoardRow[]> {
  const res = await db.execute(sql`
    select r.id, r.status, r.settlement_mode, r.sequencing, r.deposit_pool::text tvs, r.batch_count,
           extract(epoch from r.last_batch_time)::bigint last_batch, c.stage, c.grade, c.score, c.petals, c.track
    from rollups r join current_ratings c on c.rollup_id = r.id
    order by case c.stage when '2' then 3 when '1' then 2 when '0' then 1 else 0 end desc, c.score desc, r.id`);
  return (res.rows as Record<string, unknown>[]).map((x) => {
    const petals = x.petals as Record<string, { level: string }>;
    const t = x.track as Track;
    return {
      id: String(x.id),
      status: String(x.status),
      settlement: String(x.settlement_mode),
      sequencing: (x.sequencing as string | null) ?? null,
      stage: String(x.stage),
      grade: (x.grade as string | null) ?? null,
      score: Number(x.score),
      levels: Object.fromEntries(Object.entries(petals).map(([k, p]) => [k, p.level])) as Levels,
      tvsUqor: String(x.tvs ?? "0"),
      batches: Number(x.batch_count),
      anchoredRecent: t.anchoredRecent,
      windowBatches: t.windowBatches,
      lastBatchAt: num(x.last_batch),
      upheld: t.upheld,
      independent: t.independent,
      withdrawalsPaid: t.withdrawalsPaid,
    };
  });
}

export interface ReceiptSummary {
  batchIndex: number;
  valid: boolean;
  checks: Record<string, boolean> | null;
  error: string | null;
  checkedAt: number;
  receiptHash: string | null;
}

export interface IncidentRow {
  txHash: string;
  rollupId: string;
  batchIndex: number | null;
  challenger: string;
  kind: string;
  height: number;
  time: number;
  slashedUqor: string | null;
  secondsToCatch: number | null;
}

export interface RollupDetail {
  id: string;
  layerId: string;
  creator: string;
  status: string;
  settlement: string;
  proofSystem: string | null;
  executionVm: string | null;
  sequencing: string | null;
  da: string | null;
  privacy: string;
  challengeWindowSec: number | null;
  challengeBond: string;
  stakeAmount: string;
  escrowBalance: string;
  depositPool: string;
  members: string[];
  createdHeight: number | null;
  stage: string;
  grade: string | null;
  score: number;
  petals: Record<string, PetalDetail>;
  track: Track;
  missingForNext: string[];
  ratedAt: number;
  methodVersion: string;
  lastBatchAt: number | null;
  creatorPqc: { registered: boolean | null; proven: boolean | null; kem: boolean | null };
  receipt: ReceiptSummary | null;
}

export async function rollupDetail(db: Executor, id: string): Promise<RollupDetail | null> {
  const res = await db.execute(sql`
    select r.id, r.layer_id, r.creator, r.status, r.settlement_mode, r.proof_system, r.execution_vm, r.sequencing, r.da_backend, r.privacy,
           r.challenge_window_sec, r.challenge_bond::text challenge_bond, r.stake_amount::text stake_amount, r.escrow_balance::text escrow_balance,
           r.deposit_pool::text deposit_pool, r.members, r.created_height, extract(epoch from r.last_batch_time)::bigint last_batch, r.creator_pqc_registered, r.creator_pqc_proven, r.creator_kem,
           c.stage, c.grade, c.score, c.petals, c.track, c.missing_for_next, extract(epoch from c.computed_at)::bigint rated_at, c.method_version
    from rollups r join current_ratings c on c.rollup_id = r.id where r.id = ${id}`);
  const x = (res.rows as Record<string, unknown>[])[0];
  if (!x) return null;
  const rc = await db.execute(sql`
    select x.batch_index, x.valid, x.checks, x.error, extract(epoch from x.checked_at)::bigint checked_at, x.receipt_hash
    from receipts x join (select max(batch_index) bi from batches where rollup_id = ${id} and anchored is true and status <> 'rejected') n on n.bi = x.batch_index
    where x.rollup_id = ${id}`);
  const r0 = (rc.rows as Record<string, unknown>[])[0];
  return {
    id: String(x.id),
    layerId: String(x.layer_id),
    creator: String(x.creator),
    status: String(x.status),
    settlement: String(x.settlement_mode),
    proofSystem: (x.proof_system as string | null) ?? null,
    executionVm: (x.execution_vm as string | null) ?? null,
    sequencing: (x.sequencing as string | null) ?? null,
    da: (x.da_backend as string | null) ?? null,
    privacy: String(x.privacy ?? ""),
    challengeWindowSec: num(x.challenge_window_sec),
    challengeBond: String(x.challenge_bond ?? "0"),
    stakeAmount: String(x.stake_amount ?? "0"),
    escrowBalance: String(x.escrow_balance ?? "0"),
    depositPool: String(x.deposit_pool ?? "0"),
    members: Array.isArray(x.members) ? (x.members as string[]) : [],
    createdHeight: num(x.created_height),
    stage: String(x.stage),
    grade: (x.grade as string | null) ?? null,
    score: Number(x.score),
    petals: x.petals as Record<string, PetalDetail>,
    track: x.track as Track,
    missingForNext: (x.missing_for_next as string[]) ?? [],
    ratedAt: Number(x.rated_at),
    methodVersion: String(x.method_version),
    lastBatchAt: num(x.last_batch),
    creatorPqc: { registered: (x.creator_pqc_registered as boolean | null) ?? null, proven: (x.creator_pqc_proven as boolean | null) ?? null, kem: (x.creator_kem as boolean | null) ?? null },
    receipt: r0
      ? { batchIndex: Number(r0.batch_index), valid: r0.valid === true, checks: (r0.checks as Record<string, boolean> | null) ?? null, error: (r0.error as string | null) ?? null, checkedAt: Number(r0.checked_at), receiptHash: (r0.receipt_hash as string | null) ?? null }
      : null,
  };
}

export interface BatchRow {
  batchIndex: number;
  status: string;
  txCount: number | null;
  stateRoot: string | null;
  submittedAt: number | null;
  submitter: string | null;
  submitTxHash: string | null;
  anchored: boolean | null;
  /** Independent re-execution of this batch (null: not attempted). */
  replay: { status: string; reason: string | null } | null;
  /** The chain upheld a fraud challenge against this batch. */
  challenged: boolean;
}

/** Keyset pagination, newest first. `cursor` is the last batch_index of the previous page. */
export async function batchesPage(db: Executor, id: string, cursor: number | null, limit = 50): Promise<{ items: BatchRow[]; nextCursor: number | null }> {
  const lim = Math.min(Math.max(limit, 1), 100);
  const res = await db.execute(sql`
    select b.batch_index, b.status, b.tx_count, b.state_root, extract(epoch from b.submitted_time)::bigint submitted, b.submitter, b.submit_tx_hash, b.anchored,
           r.status replay_status, r.reason replay_reason,
           exists (select 1 from incidents i where i.rollup_id = b.rollup_id and i.batch_index = b.batch_index) challenged
    from batches b left join replays r on r.rollup_id = b.rollup_id and r.batch_index = b.batch_index
    where b.rollup_id = ${id} and (${cursor}::int is null or b.batch_index < ${cursor}::int)
    order by b.batch_index desc limit ${lim + 1}`);
  const rows = (res.rows as Record<string, unknown>[]).map((x) => ({
    batchIndex: Number(x.batch_index),
    status: String(x.status),
    txCount: num(x.tx_count),
    stateRoot: (x.state_root as string | null) ?? null,
    submittedAt: num(x.submitted),
    submitter: (x.submitter as string | null) ?? null,
    submitTxHash: (x.submit_tx_hash as string | null) ?? null,
    anchored: (x.anchored as boolean | null) ?? null,
    replay: x.replay_status ? { status: String(x.replay_status), reason: (x.replay_reason as string | null) ?? null } : null,
    challenged: x.challenged === true,
  }));
  const more = rows.length > lim;
  const items = more ? rows.slice(0, lim) : rows;
  return { items, nextCursor: more ? items[items.length - 1]!.batchIndex : null };
}

export async function incidentsFeed(db: Executor, opts: { rollupId?: string; limit?: number } = {}): Promise<IncidentRow[]> {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200);
  const rid = opts.rollupId ?? null;
  const res = await db.execute(sql`
    select tx_hash, rollup_id, batch_index, challenger, challenger_kind, height, extract(epoch from time)::bigint t, slashed_uqor::text slashed, seconds_to_catch
    from incidents where ${rid}::text is null or rollup_id = ${rid}::text
    order by time desc, tx_hash limit ${limit}`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({
    txHash: String(x.tx_hash),
    rollupId: String(x.rollup_id),
    batchIndex: num(x.batch_index),
    challenger: String(x.challenger),
    kind: String(x.challenger_kind),
    height: Number(x.height),
    time: Number(x.t),
    slashedUqor: (x.slashed as string | null) ?? null,
    secondsToCatch: num(x.seconds_to_catch),
  }));
}

export interface WatcherRow {
  address: string;
  label: string | null;
  attributionUrl: string | null;
  won: number;
  rollups: number;
  fastestSec: number | null;
  medianSec: number | null;
  lastSeen: number | null;
}

export async function watcherBoard(db: Executor): Promise<WatcherRow[]> {
  const res = await db.execute(sql`
    select address, label, attribution_url, challenges_won, rollups_covered, fastest_catch_sec, median_catch_sec, extract(epoch from last_seen)::bigint last_seen
    from watchers order by challenges_won desc, address`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({
    address: String(x.address),
    label: (x.label as string | null) ?? null,
    attributionUrl: (x.attribution_url as string | null) ?? null,
    won: Number(x.challenges_won),
    rollups: Number(x.rollups_covered),
    fastestSec: num(x.fastest_catch_sec),
    medianSec: num(x.median_catch_sec),
    lastSeen: num(x.last_seen),
  }));
}

export interface RatingHistoryRow {
  at: number;
  stage: string;
  grade: string | null;
  score: number;
}
export async function ratingHistory(db: Executor, id: string): Promise<RatingHistoryRow[]> {
  const res = await db.execute(sql`select extract(epoch from computed_at)::bigint at, stage, grade, score from ratings where rollup_id = ${id} order by computed_at desc, id desc limit 100`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({ at: Number(x.at), stage: String(x.stage), grade: (x.grade as string | null) ?? null, score: Number(x.score) }));
}

/** Batches per day for one rollup over the last `days` days (for the liveness chart). */
export async function livenessSeries(db: Executor, id: string, days = 30): Promise<{ day: string; n: number }[]> {
  const res = await db.execute(sql`
    select to_char(d, 'YYYY-MM-DD') d, coalesce(c.n, 0)::int n
    from generate_series(((now() at time zone 'utc')::date - ${days - 1}::int)::timestamp, (now() at time zone 'utc')::date::timestamp, interval '1 day') d
    left join (select (time at time zone 'utc')::date as dy, count(*) as n from submissions where rollup_id = ${id} group by 1) c on c.dy = d::date
    order by d`);
  return (res.rows as { d: string; n: number }[]).map((x) => ({ day: x.d, n: x.n }));
}

export interface Health {
  ok: boolean;
  lastIndexedAt: number | null;
  ageSec: number | null;
  lastRun: { id: number; status: string; durationMs: number | null } | null;
  rollups: number;
}
export async function health(db: Executor, nowSec = Math.floor(Date.now() / 1000)): Promise<Health> {
  const res = await db.execute(sql`
    select id, status, extract(epoch from finished_at)::bigint fin, (stats->>'durationMs')::int ms, (select count(*)::int from rollups) n
    from indexer_runs where status in ('ok','partial') and finished_at is not null order by id desc limit 1`);
  const x = (res.rows as Record<string, unknown>[])[0];
  if (!x) return { ok: false, lastIndexedAt: null, ageSec: null, lastRun: null, rollups: 0 };
  const fin = Number(x.fin);
  const age = Math.max(0, nowSec - fin);
  return { ok: age < 30 * 60, lastIndexedAt: fin, ageSec: age, lastRun: { id: Number(x.id), status: String(x.status), durationMs: num(x.ms) }, rollups: Number(x.n) };
}

export interface VerifyOption {
  id: string;
  status: string;
  settlement: string;
  batches: number;
  /** The newest anchored, non-rejected batch: what the picker defaults to. Null when nothing was ever anchored. */
  newestAnchored: number | null;
}

export async function verifyOptions(db: Executor): Promise<VerifyOption[]> {
  const res = await db.execute(sql`
    select r.id, r.status, r.settlement_mode, r.batch_count,
           max(b.batch_index) filter (where b.anchored is true and b.status <> 'rejected') head
    from rollups r left join batches b on b.rollup_id = r.id
    group by r.id order by head desc nulls last, r.id`);
  return (res.rows as Record<string, unknown>[]).map((x) => ({
    id: String(x.id),
    status: String(x.status),
    settlement: String(x.settlement_mode),
    batches: Number(x.batch_count),
    newestAnchored: num(x.head),
  }));
}
