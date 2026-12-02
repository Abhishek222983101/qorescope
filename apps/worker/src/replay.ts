/**
 * Independent re-execution of qledger-v1 rollups.
 *   pnpm --filter @qorescope/worker replay                  # every eligible rollup
 *   pnpm --filter @qorescope/worker replay bergwacht-1      # one rollup
 *   options: --max-batches=100  --budget-sec=240 (per rollup)  --force
 * For each rollup it replays the batches in order from an empty ledger: it reads each batch's inbox entries back from the
 * transactions that posted them (every entry is checked against the chain's inbox accumulator), applies the RDK's own execution
 * rules, and compares the resulting state root and withdrawals root with the ones the chain recorded. Results go to `replays`.
 * It reports `unavailable` with the reason rather than guessing when the chain no longer holds the data.
 */
import { QledgerLedger, RestClient, executeQledger, fetchQledgerEntries, qledgerAccumulate, withdrawalsRootMatches } from "@qorechain/rdk";
import { createChain } from "@qorescope/core";
import { matchedCount, pool, upsertReplay } from "@qorescope/db";
import { sql } from "drizzle-orm";

const CHAIN_ID = process.env.QORE_CHAIN_ID ?? "qorechain-diana";
const REST = process.env.QORE_REST_URL ?? "https://api-testnet.qore.host";
const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d);
const MAX_BATCHES = arg("max-batches", 100);
const BUDGET_MS = arg("budget-sec", 240) * 1000;
const FORCE = process.argv.includes("--force");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const hex = (u: Uint8Array) => Buffer.from(u).toString("hex");
const norm = (s: string | null) => (s ?? "").toLowerCase().replace(/^0x/, "");

const p = pool();
const db = p.db as never;
const chain = createChain({ rps: 3 });
const rest = new RestClient(REST, { fetch: chain.fetch as never });

const rollups = (await p.db.execute(sql`select id, batch_count from rollups where execution_vm = 'qledger-v1' and batch_count > 0 order by batch_count, id`)).rows as { id: string; batch_count: number }[];
const summary: string[] = [];

for (const r of rollups) {
  if (only.length > 0 && !only.includes(r.id)) continue;
  const rows = (await p.db.execute(sql`select batch_index, inbox_start, inbox_end, state_root, withdrawals_root, withdrawals_root_reduced from batches where rollup_id = ${r.id} order by batch_index`)).rows as Record<string, unknown>[];
  if (rows.length > MAX_BATCHES) {
    summary.push(`${r.id}: skipped, ${rows.length} batches is over --max-batches=${MAX_BATCHES}`);
    continue;
  }
  if (!FORCE && (await matchedCount(db, r.id)) === rows.length) {
    summary.push(`${r.id}: already verified (${rows.length} of ${rows.length}), no new batches`);
    continue;
  }
  const started = Date.now();
  let ledger = new QledgerLedger();
  let acc: Uint8Array = new Uint8Array(32);
  let from = 0;
  let ok = 0, bad = 0, unavailable = 0;
  const stopWith = async (fromIdx: number, reason: string) => {
    for (const x of rows.slice(fromIdx)) {
      await upsertReplay(db, { rollupId: r.id, batchIndex: Number(x.batch_index), status: "unavailable", entries: null, computedStateRoot: null, computedWithdrawalsRoot: null, reason });
      unavailable++;
    }
  };
  for (let i = 0; i < rows.length; i++) {
    const b = rows[i]!;
    if (Date.now() - started > BUDGET_MS) {
      summary.push(`${r.id}: time budget reached after ${i} batches; the rest were not replayed this run`);
      break;
    }
    const start = Number(b.inbox_start), end = Number(b.inbox_end);
    if (start !== from) {
      await stopWith(i, `The batches are not contiguous (this one starts at inbox position ${start}, the replay is at ${from}), so the state cannot be carried forward.`);
      break;
    }
    try {
      const entries = await fetchQledgerEntries(rest, { chainId: CHAIN_ID, rollupId: r.id, from: start, to: end, accFrom: acc });
      const res = executeQledger({ chainId: CHAIN_ID, rollupId: r.id }, ledger, entries);
      const sr = hex(res.stateRoot), wr = hex(res.withdrawalsRoot);
      const good = sr === norm(b.state_root as string) && withdrawalsRootMatches((b.withdrawals_root as string) ?? "", res.withdrawalsRoot, b.withdrawals_root_reduced === true);
      await upsertReplay(db, { rollupId: r.id, batchIndex: Number(b.batch_index), status: good ? "match" : "diff", entries: entries.length, computedStateRoot: sr, computedWithdrawalsRoot: wr, reason: good ? null : `Re-execution gives state root ${sr.slice(0, 12)}… and withdrawals root ${wr ? wr.slice(0, 12) + "…" : "(none)"}; the chain recorded ${norm(b.state_root as string).slice(0, 12)}… and ${norm(b.withdrawals_root as string).slice(0, 12) || "(none)"}.` });
      good ? ok++ : bad++;
      acc = qledgerAccumulate({ chainId: CHAIN_ID, rollupId: r.id, from: start, accFrom: acc, entries });
      from = end;
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      const pruned = /no longer holds|pruned|not found|404/i.test(m);
      await stopWith(i, pruned ? "The chain has pruned the posted data this batch needs (it keeps it for about 10 days), and a replay has to start from the first batch." : `Could not read the batch's inputs from the chain: ${m.slice(0, 160)}`);
      break;
    }
  }
  summary.push(`${r.id}: ${rows.length} batches, ${ok} match, ${bad} differ, ${unavailable} unavailable (${Math.round((Date.now() - started) / 1000)}s)`);
  console.log(summary[summary.length - 1]);
}
console.log("\n" + summary.join("\n"));
await p.end();
