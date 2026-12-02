import "server-only";
import { StargateClient } from "@cosmjs/stargate";
import { evmWindowCost, evmWindowStatus } from "@qorechain/evm";
import { EthNativeSigner, deriveUnifiedAccount, openEvmWindowMsg, type UnifiedAccount } from "@qorechain/sdk";
import { createPublicClient, createWalletClient, decodeErrorResult, defineChain, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { attestationsAbi } from "./attestations-abi";
import { kv } from "./kv";
import { REFUSALS, type RefusalName } from "./verdict-logic";

/** Environment with the documented names and defaults (docs/03-SYSTEM/CANON.md §10). Read at call time, never at import. */
export const cfg = () => ({
  rest: process.env.QORE_REST_URL ?? "https://api-testnet.qore.host",
  rpc: process.env.QORE_RPC_URL ?? "https://rpc-testnet.qore.host",
  evm: process.env.QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host",
  chainId: process.env.QORE_CHAIN_ID ?? "qorechain-diana",
  contract: (process.env.ATTESTATIONS_ADDRESS ?? "") as Hex,
  feeUqor: BigInt(process.env.PUBLISH_FEE_UQOR ?? "250000"),
  dailyCap: Number(process.env.RELAY_DAILY_CAP ?? "40"),
  minBalanceUqor: BigInt(process.env.MIN_PUBLISHER_BALANCE_UQOR ?? "5000000"),
});

const evmChain = (url: string) => defineChain({ id: 9800, name: "QoreChain testnet", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: [url] } } });
export const publicClient = () => createPublicClient({ chain: evmChain(cfg().evm), transport: http(cfg().evm) });

let account: Promise<UnifiedAccount> | undefined;
/** The publisher account, derived once from PUBLISHER_MNEMONIC. Never logged, never returned to a client. */
export function publisher(): Promise<UnifiedAccount> {
  account ??= (async () => {
    const m = process.env.PUBLISHER_MNEMONIC;
    if (!m) throw new Error("publisher-not-configured");
    return deriveUnifiedAccount(m, 0);
  })();
  return account;
}

export async function publisherAddresses(): Promise<{ qor: string; evm: string }> {
  const a = await publisher();
  return { qor: a.cosmos, evm: a.evm.toLowerCase() };
}

export async function balanceUqor(address: string): Promise<bigint> {
  const r = await fetch(`${cfg().rest}/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=uqor`, { signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`balance read failed: ${r.status}`);
  return BigInt(((await r.json()) as { balance?: { amount?: string } }).balance?.amount ?? "0");
}

/** The contract's `nonces(signer)`: what the next verdict from this account must carry. */
export async function contractNonce(signerEvm: string): Promise<bigint> {
  return publicClient().readContract({ address: cfg().contract, abi: attestationsAbi, functionName: "nonces", args: [signerEvm as Hex] });
}

/** The chain's own clock (latest block time), so drafts do not depend on this server's clock. */
export async function chainNow(): Promise<number> {
  try {
    return Number((await publicClient().getBlock()).timestamp);
  } catch {
    return Math.floor(Date.now() / 1000);
  }
}

/** Opens (or refreshes) the publisher's EVM window scoped to the Attestations contract when it is missing or nearly spent. */
export async function ensureWindow(): Promise<{ opened: boolean }> {
  const c = cfg();
  const acc = await publisher();
  const w = await evmWindowStatus({ rest: c.rest, address: acc.cosmos });
  if (w.found && w.live && Number(w.remainingTxs) >= 3 && Number(w.remainingBlocks) >= 600) return { opened: false };

  const maxTxs = 100n;
  const maxValue = evmWindowCost({ gas: 3_000_000n, maxFeePerGas: 250_000_000_000n }) * maxTxs;
  const msg = openEvmWindowMsg({ sender: acc.cosmos, blocks: 17_280n, maxTxs, maxValue, allowedTargets: [c.contract] });
  const seq = await fetch(`${c.rest}/cosmos/auth/v1beta1/accounts/${acc.cosmos}`).then((r) => r.json() as Promise<{ account?: { base_account?: Record<string, string> } & Record<string, string> }>);
  const a = seq.account?.base_account ?? seq.account ?? {};
  const signer = new EthNativeSigner(acc, { signMode: "hybrid", rest: c.rest });
  const transport = await StargateClient.connect(c.rpc);
  try {
    await signer.signAndBroadcast(transport, {
      chainId: c.chainId,
      accountNumber: BigInt(a.account_number ?? "0"),
      sequence: BigInt(a.sequence ?? "0"),
      fee: { amount: [{ denom: "uqor", amount: "100000" }], gas: "800000" },
      messages: [msg],
    });
  } finally {
    transport.disconnect();
  }
  await new Promise((r) => setTimeout(r, 7000));
  return { opened: true };
}

export interface PublishInput {
  rollupId: string;
  batch: number;
  verdict: "VALID" | "INVALID";
  receiptHash: string; // 0x + 64 hex
  signerEvm: string;
  nonce: number;
  issuedAt: number;
  expiresAt: number;
  signatureHex: string; // without 0x
}

export type PublishResult = { ok: true; evmTxHash: string; onchainId: string; blockNumber: number } | { ok: false; kind: "refused"; refusal: RefusalName } | { ok: false; kind: "infra"; message: string };

/** The refusal name inside a viem error, or undefined when the error is not one of the contract's refusals. */
export function refusalFrom(e: unknown): RefusalName | undefined {
  const walk = (e as { walk?: (f: (x: unknown) => boolean) => unknown })?.walk;
  const hit = typeof walk === "function" ? (walk.call(e, (x) => typeof (x as { data?: unknown })?.data === "string" && String((x as { data: string }).data).startsWith("0x")) as { data?: string } | null) : null;
  const data = (hit?.data ?? (e as { cause?: { data?: string } })?.cause?.data ?? (e as { data?: string })?.data) as Hex | undefined;
  if (!data) return undefined;
  try {
    const d = decodeErrorResult({ abi: attestationsAbi, data });
    return d.errorName === "Refused" ? REFUSALS[Number(d.args?.[0])] : undefined;
  } catch {
    return undefined;
  }
}

/** Serialises relays: one account, one nonce stream. A short Redis lock; without Redis (local dev) there is no lock. */
async function withLock<T>(f: () => Promise<T>): Promise<T> {
  const r = kv();
  if (!r) return f();
  const key = "qs:relay:lock";
  const token = crypto.randomUUID();
  const deadline = Date.now() + 25_000;
  while (!(await r.set(key, token, { nx: true, ex: 90 }))) {
    if (Date.now() > deadline) throw new Error("relay-busy");
    await new Promise((x) => setTimeout(x, 600));
  }
  try {
    return await f();
  } finally {
    if ((await r.get<string>(key)) === token) await r.del(key);
  }
}

/** Simulate first (a refusal is named and free), then send and wait for the receipt. */
export function publishVerdict(p: PublishInput): Promise<PublishResult> {
  return withLock(async (): Promise<PublishResult> => {
    const c = cfg();
    const acc = await publisher();
    const pub = publicClient();
    const wallet = createWalletClient({ account: privateKeyToAccount(acc.privateKey as Hex), chain: evmChain(c.evm), transport: http(c.evm) });
    const args = {
      rollupId: p.rollupId,
      batch: BigInt(p.batch),
      verdict: p.verdict === "VALID" ? 1 : 0,
      receiptHash: p.receiptHash as Hex,
      signer: p.signerEvm as Hex,
      nonce: BigInt(p.nonce),
      issuedAt: BigInt(p.issuedAt),
      expiresAt: BigInt(p.expiresAt),
    };
    const sig = `0x${p.signatureHex}` as Hex;
    try {
      await ensureWindow();
    } catch (e) {
      return { ok: false, kind: "infra", message: `window: ${(e as Error).message}`.slice(0, 160) };
    }
    let gas: bigint;
    try {
      gas = await pub.estimateContractGas({ address: c.contract, abi: attestationsAbi, functionName: "publish", args: [args, sig], account: wallet.account });
    } catch (e) {
      const refusal = refusalFrom(e);
      return refusal ? { ok: false, kind: "refused", refusal } : { ok: false, kind: "infra", message: String((e as Error).message).slice(0, 160) };
    }
    try {
      const hash = await wallet.writeContract({ address: c.contract, abi: attestationsAbi, functionName: "publish", args: [args, sig], gas: (gas * 125n) / 100n > 3_000_000n ? 3_000_000n : (gas * 125n) / 100n, maxFeePerGas: 250_000_000_000n, maxPriorityFeePerGas: 0n });
      const rcpt = await pub.waitForTransactionReceipt({ hash, timeout: 45_000 });
      if (rcpt.status !== "success") return { ok: false, kind: "infra", message: "the publish transaction reverted" };
      const id = await pub.readContract({ address: c.contract, abi: attestationsAbi, functionName: "idOf", args: [p.rollupId, BigInt(p.batch), p.signerEvm as Hex] });
      return { ok: true, evmTxHash: hash, onchainId: id, blockNumber: Number(rcpt.blockNumber) };
    } catch (e) {
      const refusal = refusalFrom(e);
      return refusal ? { ok: false, kind: "refused", refusal } : { ok: false, kind: "infra", message: String((e as Error).message).slice(0, 160) };
    }
  });
}
