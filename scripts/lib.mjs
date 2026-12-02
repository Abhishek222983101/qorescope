/**
 * Shared helpers for the account and deploy scripts. Patterns follow the create-qorechain-dapp foundry template
 * (contracts/scripts/window.ts). Secrets: the mnemonic is read from $QS_KEYS_DIR/<role>.json (mode 0600),
 * lives only in memory, and is never printed or written anywhere else.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { StargateClient } from "@cosmjs/stargate";
import { EthNativeSigner, deriveUnifiedAccount, getNetwork } from "@qorechain/sdk";

export const KEYS_DIR = process.env.QS_KEYS_DIR || join(homedir(), ".config", "qorescope");
const n = getNetwork("testnet");
export const NET = {
  chainId: n.chainId,
  rest: process.env.QORE_REST_URL || n.endpoints.rest,
  rpc: process.env.QORE_RPC_URL || n.endpoints.rpc,
  evm: process.env.QORE_EVM_RPC_URL || "https://evm-testnet.qore.host",
};
/** Hybrid transactions are large, so the gas limit is generous. */
export const FEE = { amount: [{ denom: "uqor", amount: "100000" }], gas: "800000" };

/** The role's derived account (cosmos, evm, pqc keypair, private key). Never log the returned object. */
export async function account(role) {
  const file = join(KEYS_DIR, `${role}.json`);
  const j = JSON.parse(readFileSync(file, "utf8"));
  if (!j.mnemonic) throw new Error(`${file} has no mnemonic`);
  const acc = await deriveUnifiedAccount(j.mnemonic, 0);
  if (j.cosmos && j.cosmos !== acc.cosmos) throw new Error(`${role}: derived address ${acc.cosmos} does not match the key file's ${j.cosmos}`);
  return acc;
}

export async function accountSequence(address) {
  const res = await fetch(`${NET.rest}/cosmos/auth/v1beta1/accounts/${address}`);
  if (res.status === 404) throw new Error(`${address} does not exist on chain yet: send it some QOR first`);
  if (!res.ok) throw new Error(`account query failed: HTTP ${res.status}`);
  const body = await res.json();
  const a = body.account?.base_account ?? body.account ?? {};
  return { accountNumber: BigInt(a.account_number ?? "0"), sequence: BigInt(a.sequence ?? "0") };
}

export async function broadcast(acc, mode, messages, opts = {}) {
  const { accountNumber, sequence } = await accountSequence(acc.cosmos);
  const signer = new EthNativeSigner(acc, { signMode: mode, rest: NET.rest });
  const transport = await StargateClient.connect(NET.rpc);
  try {
    const res = await signer.signAndBroadcast(transport, { chainId: NET.chainId, accountNumber, sequence, fee: opts.fee ?? FEE, messages, memo: opts.memo });
    return res.transactionHash;
  } finally {
    transport.disconnect();
  }
}

export async function balanceUqor(address) {
  const r = await fetch(`${NET.rest}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=uqor`);
  return BigInt((await r.json()).balance?.amount ?? "0");
}

/** Appends an evidence row to docs/evidence/proof.json (tx hashes and links only, never secrets). */
import { existsSync, writeFileSync } from "node:fs";
export function recordEvidence(entry) {
  const file = new URL("../docs/evidence/proof.json", import.meta.url);
  const rows = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  const i = rows.findIndex((r) => r.id === entry.id);
  const row = { ...entry, recordedAt: new Date().toISOString() };
  if (i >= 0) rows[i] = row;
  else rows.push(row);
  writeFileSync(file, JSON.stringify(rows, null, 2) + "\n");
}
export const explorerTx = (h) => `https://dashboard.qorechain.io/explorer/tx/${h}`;
