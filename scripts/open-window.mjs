// P5.5: opens the publisher's EVM authorisation window (hybrid-signed native message).
//   node open-window.mjs --unscoped                 any EVM transaction, including contract creation (needed to deploy)
//   node open-window.mjs --scoped 0xCONTRACT        only calls to that contract (a scoped window refuses contract creation)
import { evmWindowCost, evmWindowStatus } from "@qorechain/evm";
import { openEvmWindowMsg } from "@qorechain/sdk";
import { NET, account, broadcast, explorerTx, recordEvidence } from "./lib.mjs";

const args = process.argv.slice(2);
const scoped = args.includes("--scoped");
const target = scoped ? args[args.indexOf("--scoped") + 1] : null;
if (!scoped && !args.includes("--unscoped")) throw new Error("usage: open-window.mjs --unscoped | --scoped 0xCONTRACT");
if (scoped && !/^0x[0-9a-fA-F]{40}$/.test(target ?? "")) throw new Error("--scoped needs a 0x contract address");

const acc = await account("publisher");
const blocks = BigInt(process.env.QS_WINDOW_BLOCKS ?? (scoped ? "17280" : "1200"));
const maxTxs = BigInt(process.env.QS_WINDOW_TXS ?? (scoped ? "100" : "3"));
// maxValue is value plus the maximum fee of every admitted tx: size it for `maxTxs` txs at the gas and fee cap we use.
const gas = scoped ? 3_000_000n : 6_000_000n;
const maxValue = evmWindowCost({ gas, maxFeePerGas: 250_000_000_000n }) * maxTxs;
const msg = openEvmWindowMsg({ sender: acc.cosmos, blocks, maxTxs, maxValue, ...(scoped ? { allowedTargets: [target] } : {}) });
const hash = await broadcast(acc, "hybrid", [msg]);
console.log(`${scoped ? "scoped" : "unscoped"} window opened: ${hash}\n${explorerTx(hash)}`);
await new Promise((r) => setTimeout(r, 7000));
const w = await evmWindowStatus({ rest: NET.rest, address: acc.cosmos });
console.log(w.found ? `live=${w.live}; ${w.remainingBlocks} blocks, ${w.remainingTxs} txs, ${w.remainingValue} uqor left` : "no window found");
recordEvidence(
  scoped
    ? { id: "E-11", claim: `EVM window scoped to the Attestations contract ${target} (allowed targets, ${blocks} blocks, ${maxTxs} txs)`, address: acc.cosmos, tx: hash, link: explorerTx(hash) }
    : { id: "E-10", claim: "Unscoped EVM window opened (needed to deploy: a scoped window refuses contract creation)", address: acc.cosmos, tx: hash, link: explorerTx(hash) },
);
