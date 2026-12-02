// Prints each account's chain status. Safe to run any time: read-only.
import { fetchPqcStatus, isRegisteredPqcKey } from "@qorechain/sdk";
import { evmWindowStatus } from "@qorechain/evm";
import { NET, account, balanceUqor } from "./lib.mjs";

const role = process.argv[2] ?? "publisher";
const acc = await account(role);
console.log(`${role}: ${acc.cosmos}  ${acc.evm}`);
console.log(`balance: ${Number(await balanceUqor(acc.cosmos)) / 1e6} QOR`);
const pqc = await fetchPqcStatus({ rest: NET.rest, address: acc.cosmos });
console.log(`PQC key: ${pqc.registered ? (isRegisteredPqcKey(pqc, acc.pqc.publicKey) === false ? "registered, but NOT this key" : "registered") : "not registered"}`);
const r = await fetch(`${NET.rest}/qorechain/pqc/v1/account/${acc.cosmos}`).then((x) => x.json());
console.log(`possession proven: ${r.account ? r.account.possession_proven === true : "n/a"}`);
const k = await fetch(`${NET.rest}/qorechain/pqc/v1/kem/${acc.cosmos}`).then((x) => x.json());
console.log(`KEM key: ${k.found === false ? "none" : "registered"}`);
const w = await evmWindowStatus({ rest: NET.rest, address: acc.cosmos });
console.log(w.found ? `EVM window: ${w.live ? "live" : "not usable"}; ${w.remainingBlocks} blocks, ${w.remainingTxs} txs left` : "EVM window: none");
