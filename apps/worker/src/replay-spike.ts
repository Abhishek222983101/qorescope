import { QledgerLedger, RestClient, executeQledger, fetchQledgerEntries, qledgerAccumulate } from "@qorechain/rdk";
import { createChain } from "@qorescope/core";

const id = process.argv[2] ?? "bergwacht-1";
const REST = "https://api-testnet.qore.host";
const chain = createChain({ rps: 3 });
const rc = new RestClient(REST);
const batches = await chain.listBatches(id);
const hex = (u: Uint8Array) => Buffer.from(u).toString("hex");
let ledger = new QledgerLedger();
let acc: Uint8Array = new Uint8Array(32);
let from = 0;
const CHAIN_ID = "qorechain-diana";
console.log(id, batches.length, "batches");
const maxN = Number(process.argv[3] ?? 1e9);
for (const b of batches.slice(0, maxN)) {
  const r = (b as any).raw ?? b; // eslint-disable-line @typescript-eslint/no-explicit-any
  const start = Number(r.inbox_start ?? 0), end = Number(r.inbox_end ?? 0);
  if (start !== from) { console.log(`batch ${r.batch_index ?? ""}: inbox start ${start} != replayed position ${from}; stop`); break; }
  const entries = await fetchQledgerEntries(rc, { chainId: CHAIN_ID, rollupId: id, from: start, to: end, accFrom: acc });
  const res = executeQledger({ chainId: CHAIN_ID, rollupId: id }, ledger, entries);
  const sr = hex(res.stateRoot), wr = hex(res.withdrawalsRoot);
  const want = String(r.state_root ?? "").toLowerCase().replace(/^0x/, ""), wantW = String(r.withdrawals_root ?? "").toLowerCase().replace(/^0x/, "");
  console.log(`batch ${r.batch_index}: entries ${entries.length} state ${sr === want ? "MATCH" : "DIFF"} withdrawals ${wr === wantW || (wr === "" && wantW === "") ? "MATCH" : `DIFF(${wr.slice(0, 8)} vs ${wantW.slice(0, 8)})`}`);
  acc = qledgerAccumulate({ chainId: CHAIN_ID, rollupId: id, from: start, accFrom: acc, entries });
  from = end;
}
