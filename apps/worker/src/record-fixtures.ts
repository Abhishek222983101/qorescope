/**
 * Records live chain data as test fixtures (free REST reads, run on purpose).
 *   pnpm --filter @qorescope/worker record-fixtures
 * Writes packages/core/fixtures/*.json. Never records keys or secrets (there are none in these reads).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSettlementReceipt, verifySettlementReceipt } from "@qorechain/rdk";
import { createChain, extractIncidents, extractSubmissions } from "@qorescope/core";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "core", "fixtures");
mkdirSync(out, { recursive: true });
const save = (name: string, data: unknown) => {
  writeFileSync(join(out, name), JSON.stringify(data, null, 1));
  console.log("wrote", name);
};

/** METHOD §7: one rollup per behaviour. */
const SAMPLE = ["bergwacht-1", "setoff-1", "quill-ledger-1", "augury-oracle", "wicketgate-pay", "cloister-dev-1"];
const RECEIPTS: [string, number][] = [["bergwacht-1", 5], ["wicketgate-pay", 1]];

const chain = createChain({ rps: 3 });
const height = await chain.latestHeight();
save("meta.json", { recordedAt: new Date().toISOString(), height });

const rollupsBody = await chain.getJson("/qorechain/rdk/v1/rollups");
save("rollups.json", rollupsBody);

for (const id of SAMPLE) {
  save(`rollup-${id}.json`, await chain.getJson(`/qorechain/rdk/v1/rollup/${id}`));
  save(`batches-${id}.json`, await chain.getJson(`/qorechain/rdk/v1/batches/${id}`, { limit: 100 }));
  try {
    save(`anchor-${id}.json`, await chain.getJson(`/qorechain/multilayer/v1/anchor/${id}`));
  } catch (e) {
    console.log("no anchor for", id, (e as Error).message);
  }
}

const txs = await chain.searchTxs("message.action='/qorechain.rdk.v1.MsgChallengeBatch'");
save("incidents.json", txs.flatMap(extractIncidents));
save("submissions-sample.json", (await chain.searchTxs("message.action='/qorechain.rdk.v1.MsgSubmitBatch'", { fromHeight: height - 20_000, maxPages: 5 })).flatMap(extractSubmissions));

for (const [id, n] of RECEIPTS) {
  const receipt = await buildSettlementReceipt(chain.rdk, id, n);
  const result = await verifySettlementReceipt(receipt, { client: chain.rdk });
  save(`receipt-${id}-${n}.json`, { receipt, result });
  console.log(id, n, "valid:", result.valid, result.checks);
}
console.log("requests", chain.fetch.stats);
