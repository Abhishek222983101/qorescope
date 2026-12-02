/**
 * Qorescope indexer. Reads QoreChain once, writes Neon; the website only ever reads Neon.
 *   pnpm index                       incremental run (GitHub Actions, every 10 min)
 *   pnpm --filter @qorescope/worker backfill     full history from block 0
 * Design: docs/03-SYSTEM/SYSTEM-ARCHITECTURE.md §7.5. Idempotent: any range can be re-run.
 */
import {
  checkReceipt,
  createChain,
  extractDeposits,
  extractIncidents,
  extractPosted,
  extractSubmissions,
  extractWithdrawals,
  receiptHash,
  RollupSchema,
  type Chain,
} from "@qorescope/core";
import { computeAndStoreRatings, schema, pool } from "@qorescope/db";
import { eq, sql } from "drizzle-orm";
import { dispatchAlerts } from "./alerts";

const BACKFILL = process.argv.includes("--backfill");
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const LOCK_KEY = 42;
const SAFETY_BLOCKS = 5;
const RUN_BUDGET_MS = 8 * 60_000;

const stats = {
  rollups: 0, batches: 0, anchors: 0, submissions: 0, incidents: 0, withdrawals: 0, deposits: 0, posted: 0,
  receipts: 0, receiptsInvalid: 0, requests: 0, http429: 0, failedRollups: [] as string[],
};

const log = (evt: string, extra: Record<string, unknown> = {}) => console.log(JSON.stringify({ evt, ...extra }));

function chunks<T>(a: T[], n = 200): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
}

async function main() {
  const t0 = Date.now();
  const { db, pool: pg, end } = pool();
  const lockClient = await pg.connect();
  lockClient.on("error", (e: Error) => log("lock-connection-error", { error: e.message }));
  // The lock connection sits idle during long chain reads; ping it so Neon does not close it.
  const keepalive = setInterval(() => void lockClient.query("select 1").catch(() => undefined), 30_000);
  const got = (await lockClient.query("select pg_try_advisory_lock($1) as ok", [LOCK_KEY])).rows[0]?.ok;
  if (!got) {
    clearInterval(keepalive);
    log("skip", { reason: "another run holds the lock" });
    lockClient.release();
    await end();
    return;
  }
  // A run that died without cleaning up would stay "running" forever.
  await db.execute(sql`update indexer_runs set status = 'failed', error = 'abandoned', finished_at = now() where status = 'running' and started_at < now() - interval '20 minutes'`);
  const [run] = await db.insert(schema.indexerRuns).values({ status: "running" }).returning({ id: schema.indexerRuns.id });
  const runId = run!.id;
  const chain = createChain({ rps: 4, onRetry: (i) => log("retry", i) });
  let status: "ok" | "partial" | "failed" = "ok";
  let error: string | null = null;

  const deadline = () => Date.now() - t0 > RUN_BUDGET_MS;

  try {
    const tip = await chain.latestHeight();
    log("start", { tip, backfill: BACKFILL });

    await stepRollups(db, chain);
    await stepTxs(db, chain, tip);
    await stepBatches(db, chain, deadline);
    await stepAnchors(db, chain, deadline);
    await stepDerived(db);
    await stepCreators(db, chain, deadline);
    await stepReceipts(db, chain, deadline);
    await stepRatings(db);

    if (stats.failedRollups.length) status = "partial";
  } catch (e) {
    status = "failed";
    error = e instanceof Error ? e.message : String(e);
    log("error", { error });
  } finally {
    stats.requests = chain.fetch.stats.requests;
    stats.http429 = chain.fetch.stats.http429;
    await db
      .update(schema.indexerRuns)
      .set({ finishedAt: new Date(), status, stats: { ...stats, durationMs: Date.now() - t0 }, error })
      .where(eq(schema.indexerRuns.id, runId));
    clearInterval(keepalive);
    await lockClient.query("select pg_advisory_unlock($1)", [LOCK_KEY]).catch(() => undefined);
    lockClient.release();
    await end();
  }
  log("done", { status, ms: Date.now() - t0, ...stats });
  if (status === "ok" || status === "partial") await revalidate();
  if (status === "failed") process.exitCode = 1;
}

type Db = ReturnType<typeof pool>["db"];

/* ───────── rollups ───────── */
async function stepRollups(db: Db, chain: Chain) {
  const body = await chain.getJson("/qorechain/rdk/v1/rollups");
  const items = ((body.rollups as unknown[]) ?? []).filter((r) => !ONLY || (r as { rollup_id?: string }).rollup_id === ONLY);
  for (const raw of items) {
    const r = RollupSchema.parse(raw);
    const row = {
      id: r.id, layerId: r.layerId, creator: r.creator, profile: r.profile, settlementMode: r.settlementMode,
      proofSystem: r.proofSystem, executionVm: r.executionVm, vmType: r.vmType, sequencing: r.sequencing,
      daBackend: r.daBackend, privacy: r.privacy, status: r.status, hasVerificationKey: r.hasVerificationKey,
      challengeWindowSec: r.challengeWindowSec, challengeBond: r.challengeBond, stakeAmount: r.stakeAmount,
      escrowBalance: r.escrowBalance, depositPool: r.depositPool, members: r.members, createdHeight: r.createdHeight,
      raw, indexedAt: new Date(),
    };
    await db.insert(schema.rollups).values(row).onConflictDoUpdate({ target: schema.rollups.id, set: { ...row, id: undefined } });
    stats.rollups++;
  }
  log("rollups", { n: stats.rollups });
}

/* ───────── transactions: submissions, incidents, withdrawals, deposits ───────── */
async function cursor(db: Db, key: string): Promise<number | undefined> {
  if (BACKFILL) return undefined;
  const [row] = await db.select().from(schema.cursors).where(eq(schema.cursors.key, key));
  // Re-read the boundary height: every insert is idempotent, so overlap is harmless and a gap is impossible.
  return row ? row.height : undefined;
}
async function setCursor(db: Db, key: string, height: number) {
  await db.insert(schema.cursors).values({ key, height }).onConflictDoUpdate({ target: schema.cursors.key, set: { height, updatedAt: new Date() } });
}

async function stepTxs(db: Db, chain: Chain, tip: number) {
  const RDK = "/qorechain.rdk.v1.";
  const jobs = [
    { key: "tx:MsgSubmitBatch", msg: "MsgSubmitBatch" },
    { key: "tx:MsgChallengeBatch", msg: "MsgChallengeBatch" },
    { key: "tx:MsgExecuteWithdrawal", msg: "MsgExecuteWithdrawal" },
    { key: "tx:MsgDepositToRollup", msg: "MsgDepositToRollup" },
    { key: "tx:MsgPostRollupData", msg: "MsgPostRollupData" },
  ] as const;
  const keep = <T extends { rollupId: string }>(rows: T[]) => rows.filter((r) => !ONLY || r.rollupId === ONLY);

  async function store(msg: (typeof jobs)[number]["msg"], page: Parameters<typeof extractSubmissions>[0][]) {
    if (msg === "MsgSubmitBatch") {
      const rows = keep(page.flatMap(extractSubmissions));
      for (const c of chunks(rows)) await db.insert(schema.submissions).values(c).onConflictDoNothing();
      stats.submissions += rows.length;
    } else if (msg === "MsgChallengeBatch") {
      const rows = keep(page.flatMap(extractIncidents));
      for (const c of chunks(rows)) {
        await db
          .insert(schema.incidents)
          .values(c.map((r) => ({ ...r, outcome: "upheld", raw: null })))
          .onConflictDoUpdate({
            target: [schema.incidents.txHash, schema.incidents.msgIndex],
            set: { challengerKind: sql`excluded.challenger_kind`, slashedUqor: sql`excluded.slashed_uqor`, rewardUqor: sql`excluded.reward_uqor` },
          });
      }
      stats.incidents += rows.length;
    } else if (msg === "MsgExecuteWithdrawal") {
      const rows = keep(page.flatMap(extractWithdrawals));
      for (const c of chunks(rows)) await db.insert(schema.withdrawals).values(c).onConflictDoNothing();
      stats.withdrawals += rows.length;
    } else if (msg === "MsgPostRollupData") {
      const rows = keep(page.flatMap(extractPosted));
      for (const c of chunks(rows, 500)) {
        await db
          .insert(schema.postedData)
          .values(c.map((r) => ({ rollupId: r.rollupId, height: r.height, idx: r.sequence, poster: r.poster, payload: r.payload, dataHash: r.dataHash, size: r.size, source: "posted_data" })))
          .onConflictDoNothing();
      }
      stats.posted += rows.length;
    } else {
      const rows = keep(page.flatMap(extractDeposits));
      for (const c of chunks(rows)) await db.insert(schema.deposits).values(c).onConflictDoNothing();
      stats.deposits += rows.length;
    }
  }

  for (const job of jobs) {
    const from = await cursor(db, job.key);
    let txs = 0;
    let maxH = 0;
    // Page by page: rows are stored and the cursor advances as we go, so an interrupted run resumes where it stopped.
    for await (const page of chain.iterateTxs(`message.action='${RDK}${job.msg}'`, { fromHeight: from })) {
      await store(job.msg, page);
      txs += page.length;
      maxH = Math.max(maxH, ...page.map((p) => Number(p.response.height)));
      await setCursor(db, job.key, maxH);
    }
    // Everything up to a few blocks behind the tip is now stored.
    await setCursor(db, job.key, Math.max(maxH, tip - SAFETY_BLOCKS));
    log("txs", { job: job.msg, txs, from: from ?? 0 });
  }
}

/* ───────── batches ───────── */
async function stepBatches(db: Db, chain: Chain, deadline: () => boolean) {
  const rollups = await db.select({ id: schema.rollups.id, last: schema.rollups.lastBatchIndex }).from(schema.rollups);
  for (const r of rollups) {
    if (deadline()) { stats.failedRollups.push(r.id); continue; }
    if (ONLY && r.id !== ONLY) continue;
    try {
      // Statuses change (pending → finalized) and rejected batches are replaced: re-read a trailing window each run.
      const start = BACKFILL || r.last === null ? undefined : Math.max(0, r.last - 60);
      const batches = await chain.listBatches(r.id, start);
      for (const c of chunks(batches, 100)) {
        await db
          .insert(schema.batches)
          .values(c.map((b) => ({ ...b })))
          .onConflictDoUpdate({
            target: [schema.batches.rollupId, schema.batches.batchIndex],
            set: {
              stateRoot: sql`excluded.state_root`, prevStateRoot: sql`excluded.prev_state_root`, dataHash: sql`excluded.data_hash`,
              withdrawalsRoot: sql`excluded.withdrawals_root`, txCount: sql`excluded.tx_count`, status: sql`excluded.status`,
              finalizedHeight: sql`excluded.finalized_height`, submittedHeight: sql`excluded.submitted_height`,
              submittedTime: sql`excluded.submitted_time`, raw: sql`excluded.raw`, indexedAt: sql`now()`,
            },
          });
      }
      stats.batches += batches.length;
    } catch (e) {
      stats.failedRollups.push(r.id);
      log("batches-failed", { rollup: r.id, error: (e as Error).message });
    }
  }
}

/* ───────── anchors (latest per layer) ───────── */
async function stepAnchors(db: Db, chain: Chain, deadline: () => boolean) {
  const rollups = await db.select({ id: schema.rollups.id, layerId: schema.rollups.layerId }).from(schema.rollups);
  for (const r of rollups) {
    if (deadline() || (ONLY && r.id !== ONLY)) continue;
    try {
      const a = await chain.getLatestAnchor(r.layerId);
      if (!a) continue;
      await db
        .insert(schema.anchors)
        .values({ layerId: a.layerId, layerHeight: a.layerHeight, rollupId: r.id, stateRoot: a.stateRoot, validatorSetHash: a.validatorSetHash, mainChainHeight: a.mainChainHeight, anchoredAt: a.anchoredAt, algorithm: "ML-DSA-87", txCount: a.txCount, signatureLen: a.signatureLen })
        .onConflictDoNothing();
      stats.anchors++;
    } catch (e) {
      log("anchor-failed", { rollup: r.id, error: (e as Error).message });
    }
  }
}

/* ───────── derived tables (pure SQL over what we stored) ───────── */
async function stepDerived(db: Db) {
  // batch ← latest submission for that (rollup, batch): submitter, tx hash, anchored flag
  await db.execute(sql`
    update batches b set submitter = s.sender, submit_tx_hash = s.tx_hash, anchored = s.anchor_signed
    from (select distinct on (rollup_id, batch_index) rollup_id, batch_index, sender, tx_hash, anchor_signed
          from submissions order by rollup_id, batch_index, height desc) s
    where b.rollup_id = s.rollup_id and b.batch_index = s.batch_index
      and (b.submit_tx_hash is distinct from s.tx_hash or b.anchored is distinct from s.anchor_signed)`);
  // rollup liveness summary
  await db.execute(sql`
    update rollups r set last_batch_index = x.last_idx, last_batch_time = x.last_time, batch_count = x.n
    from (select rollup_id, max(batch_index) last_idx, max(submitted_time) last_time, count(*)::int n from batches group by rollup_id) x
    where r.id = x.rollup_id`);
  // incidents: when was the bad batch submitted, how long did the catch take
  await db.execute(sql`
    update incidents i set bad_batch_time = s.time, seconds_to_catch = greatest(0, extract(epoch from (i.time - s.time))::int)
    from (select i2.tx_hash, i2.msg_index,
                 (select max(time) from submissions su where su.rollup_id = i2.rollup_id and su.batch_index = i2.batch_index and su.height <= i2.height) as time
          from incidents i2) s
    where i.tx_hash = s.tx_hash and i.msg_index = s.msg_index and s.time is not null`);
  // watchers = accounts with independent upheld challenges
  await db.execute(sql`
    insert into watchers (address, challenges_won, rollups_covered, fastest_catch_sec, median_catch_sec, first_seen, last_seen)
    select challenger, count(*)::int, count(distinct rollup_id)::int, min(seconds_to_catch),
           (percentile_cont(0.5) within group (order by seconds_to_catch))::int, min(time), max(time)
    from incidents where challenger_kind = 'independent' group by challenger
    on conflict (address) do update set challenges_won = excluded.challenges_won, rollups_covered = excluded.rollups_covered,
      fastest_catch_sec = excluded.fastest_catch_sec, median_catch_sec = excluded.median_catch_sec,
      first_seen = excluded.first_seen, last_seen = excluded.last_seen`);
  log("derived");
}

/* ───────── creators' post-quantum key status (refreshed hourly) ───────── */
async function stepCreators(db: Db, chain: Chain, deadline: () => boolean) {
  const rows = (await db.execute(sql`
    select distinct creator from rollups
    where creator_checked_at is null or creator_checked_at < now() - interval '1 hour'`)).rows as { creator: string }[];
  for (const { creator } of rows) {
    if (deadline()) break;
    const pqc = await chain.getPqcStatus(creator);
    const kem = await chain.hasKemKey(creator);
    await db.execute(sql`update rollups set creator_pqc_registered = ${pqc.registered}, creator_pqc_proven = ${pqc.possessionProven}, creator_kem = ${kem}, creator_checked_at = now() where creator = ${creator}`);
  }
  log("creators", { checked: rows.length });
}

/* ───────── ratings (METHOD m1) ───────── */
async function stepRatings(db: Db) {
  const r = await computeAndStoreRatings(db);
  log("ratings", r);
  // Tell people about what just changed. A failure here must never fail the indexer run.
  try {
    log("alerts", await dispatchAlerts(db as never, process.env.TELEGRAM_BOT_TOKEN));
  } catch (e) {
    console.error(JSON.stringify({ evt: "alerts-error", error: e instanceof Error ? e.message : String(e) }));
  }
}

/* ───────── receipts: newest anchored batch per rollup (RDK, 6 checks) ───────── */
async function stepReceipts(db: Db, chain: Chain, deadline: () => boolean) {
  const rows = (await db.execute(sql`
    select distinct on (b.rollup_id) b.rollup_id as rollup_id, b.batch_index as batch_index,
           (select count(*)::int from batches x where x.rollup_id = b.rollup_id) as n
    from batches b where b.anchored is true and b.status <> 'rejected'
    order by b.rollup_id, b.batch_index desc`)).rows as { rollup_id: string; batch_index: number; n: number }[];
  for (const r of rows) {
    if (deadline() || (ONLY && r.rollup_id !== ONLY)) continue;
    const [have] = await db.select().from(schema.receipts).where(sql`${schema.receipts.rollupId} = ${r.rollup_id} and ${schema.receipts.batchIndex} = ${r.batch_index}`);
    // A valid receipt for the same batch is final (chain state it was checked against does not change); retry failures.
    if (have?.valid) continue;
    const out = await checkReceipt(chain, r.rollup_id, r.batch_index, { rollupBatchCount: r.n });
    const row: typeof schema.receipts.$inferInsert = out.ok
      ? { rollupId: r.rollup_id, batchIndex: r.batch_index, receipt: out.receipt, receiptHash: receiptHash(out.receipt), valid: out.result.valid, mode: out.result.mode, checks: out.result.checks, error: null, rdkVersion: "0.9.0" }
      : { rollupId: r.rollup_id, batchIndex: r.batch_index, receipt: null, receiptHash: null, valid: false, mode: null, checks: null, error: `${out.kind}: ${out.message}`, rdkVersion: "0.9.0" };
    await db.insert(schema.receipts).values({ ...row, checkedAt: new Date() }).onConflictDoUpdate({ target: [schema.receipts.rollupId, schema.receipts.batchIndex], set: { ...row, checkedAt: new Date() } });
    stats.receipts++;
    if (!row.valid) stats.receiptsInvalid++;
  }
  log("receipts", { checked: stats.receipts, invalid: stats.receiptsInvalid });
}

/* ───────── tell the website to drop its cache (best effort; route arrives in P4.5) ───────── */
async function revalidate() {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://qorescope.vercel.app";
  const secret = process.env.CRON_SECRET;
  if (!secret) return;
  try {
    const res = await fetch(`${site}/api/internal/revalidate`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
      body: JSON.stringify({ tags: ["rollups", "stats", "watchers", "verdicts"] }),
      signal: AbortSignal.timeout(10_000),
    });
    log("revalidate", { status: res.status });
  } catch (e) {
    log("revalidate-skipped", { error: (e as Error).message });
  }
}

await main();
