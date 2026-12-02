// P5.6: the live self-test. The publisher signs a verdict about a real batch with its own ML-DSA-87 key and the deployed
// contract checks it with the real precompiles. Negative cases are simulated (eth_call: no gas, nothing recorded).
//   pnpm exec tsx --env-file=../.env selftest-publish.mjs [rollupId] [batch]
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, decodeErrorResult, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { pqSign } from "@qorechain/qoresign";
import { checkReceipt, createChain, receiptHash, signedBytes, verdictText } from "@qorescope/core";
import { NET, account, recordEvidence } from "./lib.mjs";

const rollupId = process.argv[2] ?? "bergwacht-1";
const batch = Number(process.argv[3] ?? 5);
const address = process.env.ATTESTATIONS_ADDRESS;
if (!address) throw new Error("ATTESTATIONS_ADDRESS is not set (run deploy.mjs first)");
const abi = JSON.parse(readFileSync(new URL("../contracts/out/Attestations.sol/Attestations.json", import.meta.url), "utf8")).abi;

const acc = await account("publisher");
const chain = defineChain({ id: 9800, name: "QoreChain testnet", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: [NET.evm] } } });
const pub = createPublicClient({ chain, transport: http(NET.evm) });
const wallet = createWalletClient({ account: privateKeyToAccount(acc.privateKey), chain, transport: http(NET.evm) });
const signer = wallet.account.address.toLowerCase();

// 1. The verdict comes from a real receipt check against live chain state (the same call the website makes).
const qc = createChain({ rps: 3 });
const out = await checkReceipt(qc, rollupId, batch);
if (!out.ok) throw new Error(`receipt check failed: ${out.kind}: ${out.message}`);
const verdict = out.result.valid ? "VALID" : "INVALID";
console.log(`receipt ${rollupId}/${batch}: ${verdict} (${Object.values(out.result.checks).filter(Boolean).length}/6 checks)`);

// 2. Build the exact structure and sign the exact bytes.
const block = await pub.getBlock();
const nonce = await pub.readContract({ address, abi, functionName: "nonces", args: [signer] });
const f = { rollupId, batch, verdict, receiptHash: `0x${receiptHash(out.receipt)}`, signer, nonce, issuedAt: block.timestamp, expiresAt: block.timestamp + 900n };
const text = verdictText(f);
const onchainText = await pub.readContract({ address, abi, functionName: "textOf", args: [{ ...f, batch: BigInt(batch), verdict: verdict === "VALID" ? 1 : 0 }] });
if (onchainText !== text) throw new Error("the contract's textOf differs from the TypeScript text");
console.log("contract text == TypeScript text: yes");
const signature = `0x${Buffer.from(pqSign(acc.pqc.secretKey, signedBytes(text))).toString("hex")}`;
const args = { ...f, batch: BigInt(batch), verdict: verdict === "VALID" ? 1 : 0 };

const REFUSALS = ["None", "Expired", "NotYetValid", "BadNonce", "KeyNotRegistered", "PossessionNotProven", "WrongAlgorithm", "BadSignature", "AlreadyPublished", "BadVerdict", "BadRollupId", "PrecompileUnavailable"];
const refusal = (e) => {
  // viem wraps the node's revert in several layers; the hex data sits in one of them.
  const hit = typeof e?.walk === "function" ? e.walk((x) => typeof x?.data === "string" && x.data.startsWith("0x")) : null;
  const data = hit?.data ?? e?.cause?.data ?? e?.data;
  try { const d = decodeErrorResult({ abi, data }); return `${d.errorName}(${REFUSALS[Number(d.args?.[0])] ?? d.args?.[0]}=${d.args?.[0]})`; } catch { return `unreadable revert: ${String(e?.shortMessage ?? e?.message).split("\n")[0]} | data=${String(data).slice(0, 80)}`; }
};
const sim = async (a, s) => {
  try { await pub.simulateContract({ address, abi, functionName: "publish", args: [a, s], account: wallet.account }); return "ACCEPTED"; } catch (e) { return refusal(e); }
};

// 3. Negative cases, simulated against the real precompiles.
const flipped = `0x${signature.slice(2, -2)}${(parseInt(signature.slice(-2), 16) ^ 1).toString(16).padStart(2, "0")}`;
const results = {
  "valid verdict": await sim(args, signature),
  "one signature byte flipped": await sim(args, flipped),
  "batch changed after signing": await sim({ ...args, batch: BigInt(batch) + 1n }, signature),
  "verdict flipped after signing": await sim({ ...args, verdict: 1 - args.verdict }, signature),
  "wrong nonce": await sim({ ...args, nonce: args.nonce + 1n }, signature),
};
for (const [k, v] of Object.entries(results)) console.log(`  ${k.padEnd(32)} → ${v}`);
if (results["valid verdict"] !== "ACCEPTED") throw new Error(`the valid verdict was not accepted: ${results["valid verdict"]}`);
for (const k of ["one signature byte flipped", "batch changed after signing", "verdict flipped after signing"]) if (!results[k].includes("BadSignature")) throw new Error(`"${k}" should be BadSignature(7), got ${results[k]}`);
if (!results["wrong nonce"].includes("BadNonce")) throw new Error(`wrong nonce should be BadNonce(3), got ${results["wrong nonce"]}`);

// 4. The real publish.
const gas = await pub.estimateContractGas({ address, abi, functionName: "publish", args: [args, signature], account: wallet.account });
console.log(`publishing (estimated gas ${gas})`);
const hash = await wallet.writeContract({ address, abi, functionName: "publish", args: [args, signature], gas: (gas * 125n) / 100n, maxFeePerGas: 250_000_000_000n, maxPriorityFeePerGas: 0n });
const rcpt = await pub.waitForTransactionReceipt({ hash, timeout: 120_000 });
if (rcpt.status !== "success") throw new Error(`publish reverted: ${hash}`);
const id = await pub.readContract({ address, abi, functionName: "idOf", args: [rollupId, BigInt(batch), signer] });
const rec = await pub.readContract({ address, abi, functionName: "get", args: [id] });
console.log(`PUBLISHED: ${hash}  block ${rcpt.blockNumber}  gas used ${rcpt.gasUsed}`);
console.log(`record: ${rec.rollupId} batch ${rec.batch} verdict ${rec.verdict === 1 ? "VALID" : "INVALID"} signer ${rec.signer} count=${await pub.readContract({ address, abi, functionName: "count" })}`);
const afterReplay = await sim({ ...args, nonce: args.nonce + 1n }, signature);
console.log(`  second verdict for the same batch → ${afterReplay}`);
recordEvidence({
  id: "E-12",
  claim: `Self-test: publisher signed a ${verdict} verdict about ${rollupId} batch ${batch} with its ML-DSA-87 key; Attestations verified it on chain with pqcKeyStatus (registered, possession proven) and pqcVerify; tampered variants were refused (BadSignature) and a wrong nonce too (BadNonce)`,
  contract: address, evmTx: hash, block: Number(rcpt.blockNumber), verdictId: id, rollupId, batch, verdict, receiptHash: f.receiptHash,
  verify: `cast receipt ${hash} --rpc-url ${NET.evm}`,
});
