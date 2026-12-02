// P5.5: deploys contracts/src/Attestations.sol from the publisher account with viem. Needs a live UNSCOPED EVM window.
// The private key is used in memory only. Writes the address to the gitignored .env and to docs/evidence/proof.json.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, defineChain, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { NET, account, explorerTx, recordEvidence } from "./lib.mjs";

const art = JSON.parse(readFileSync(new URL("../contracts/out/Attestations.sol/Attestations.json", import.meta.url), "utf8"));
const acc = await account("publisher");
const chain = defineChain({ id: 9800, name: "QoreChain testnet", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: [NET.evm] } } });
const pub = createPublicClient({ chain, transport: http(NET.evm) });
const wallet = createWalletClient({ account: privateKeyToAccount(acc.privateKey), chain, transport: http(NET.evm) });

const maxFeePerGas = 250_000_000_000n;
const gas = await pub.estimateGas({ account: wallet.account, data: art.bytecode.object });
const gasLimit = (gas * 125n) / 100n;
console.log(`deploying Attestations (estimated gas ${gas}, limit ${gasLimit}) from ${wallet.account.address}`);
const hash = await wallet.deployContract({ abi: art.abi, bytecode: art.bytecode.object, gas: gasLimit, maxFeePerGas, maxPriorityFeePerGas: 0n });
console.log(`deploy tx: ${hash}`);
const rcpt = await pub.waitForTransactionReceipt({ hash, timeout: 90_000 });
if (rcpt.status !== "success" || !rcpt.contractAddress) throw new Error(`deploy failed: ${rcpt.status}`);
const address = rcpt.contractAddress;
const code = (await pub.getCode({ address })) ?? "0x";
const has = (a) => code.toLowerCase().includes(a);
console.log(`contract: ${address}  (${(code.length - 2) / 2} bytes, block ${rcpt.blockNumber}, gas used ${rcpt.gasUsed})`);
console.log(`runtime code contains pqcVerify address 0a01: ${has("0000000000000000000000000000000000000a01")}; pqcKeyStatus 0a02: ${has("0000000000000000000000000000000000000a02")}`);
if (!has("0000000000000000000000000000000000000a01") || !has("0000000000000000000000000000000000000a02")) throw new Error("deployed code does not carry the precompile addresses");

// .env is gitignored; the contract address itself is public.
const envFile = new URL("../.env", import.meta.url);
let env = readFileSync(envFile, "utf8");
for (const k of ["ATTESTATIONS_ADDRESS", "NEXT_PUBLIC_ATTESTATIONS_ADDRESS"]) {
  env = new RegExp(`^${k}=`, "m").test(env) ? env.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${address}`) : env + `${k}=${address}\n`;
}
writeFileSync(envFile, env);
recordEvidence({ id: "E-09", claim: `Attestations deployed on EVM chain 9800 at ${address}; runtime code contains the pqcVerify (0a01) and pqcKeyStatus (0a02) precompile addresses`, address: wallet.account.address, contract: address, tx: hash, link: explorerTx(hash.replace(/^0x/, "").toUpperCase()), block: Number(rcpt.blockNumber) });
