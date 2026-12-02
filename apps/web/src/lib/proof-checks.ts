import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { EVIDENCE, type CheckSpec } from "./evidence";

export interface CheckResult {
  /** true: the chain confirms it. false: the chain says otherwise. null: could not reach the chain. */
  ok: boolean | null;
  text: string;
}

const REST = process.env.QORE_REST_URL ?? "https://api-testnet.qore.host";
const EVM = process.env.QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host";

async function get(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(String(r.status));
  return r.json() as Promise<Record<string, any>>; // eslint-disable-line @typescript-eslint/no-explicit-any
}
async function rpc(method: string, params: unknown[]) {
  const r = await fetch(EVM, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(String(r.status));
  return ((await r.json()) as { result: any }).result; // eslint-disable-line @typescript-eslint/no-explicit-any
}

async function run(c: CheckSpec): Promise<CheckResult> {
  try {
    if (c.kind === "cosmosTx") {
      let b: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
      try {
        b = await get(`${REST}/cosmos/tx/v1beta1/txs/${c.hash}`);
      } catch (e) {
        if ((e as Error).message === "404" || (e as Error).message === "400") return { ok: false, text: "Transaction not found on chain" };
        throw e;
      }
      const r = b.tx_response;
      if (!r || Number(r.code) !== 0) return { ok: false, text: `Transaction failed (code ${r?.code})` };
      if (c.hybrid) {
        const ev = (r.events as { type: string; attributes: { key: string; value: string }[] }[]).find((e) => e.type === "pqc_hybrid_verify");
        const st = ev?.attributes.find((a) => a.key === "status")?.value;
        return st === "verified" ? { ok: true, text: `Confirmed in block ${Number(r.height).toLocaleString("en-US")}; chain event pqc_hybrid_verify = verified` } : { ok: false, text: "Confirmed, but no verified hybrid signature event" };
      }
      return { ok: true, text: `Confirmed in block ${Number(r.height).toLocaleString("en-US")}` };
    }
    if (c.kind === "evmTx") {
      const rc = await rpc("eth_getTransactionReceipt", [c.hash]);
      if (!rc) return { ok: false, text: "Transaction not found on the EVM lane" };
      return rc.status === "0x1" ? { ok: true, text: `Succeeded in EVM block ${parseInt(rc.blockNumber, 16).toLocaleString("en-US")}` } : { ok: false, text: "Transaction reverted" };
    }
    if (c.kind === "contract") {
      const code = String(await rpc("eth_getCode", [c.address, "latest"])).toLowerCase();
      if (code.length <= 2) return { ok: false, text: "No contract code at this address" };
      const both = code.includes("0000000000000000000000000000000000000a01") && code.includes("0000000000000000000000000000000000000a02");
      return both ? { ok: true, text: `Deployed (${((code.length - 2) / 2).toLocaleString("en-US")} bytes); code contains both precompile addresses` } : { ok: false, text: "Deployed, but the precompile addresses are not in its code" };
    }
    const b = await get(`${REST}/qorechain/pqc/v1/account/${c.address}`);
    if (!b.account) return { ok: false, text: "No post-quantum key registered" };
    return !c.proven || b.account.possession_proven === true ? { ok: true, text: `Registered${b.account.possession_proven ? ", possession proven" : ""}` } : { ok: false, text: "Registered, but possession is not proven" };
  } catch {
    return { ok: null, text: "Could not reach the chain just now" };
  }
}

/** Every check, in parallel. Cached for a few minutes: chain facts about past transactions do not change. */
export async function getProofChecks(): Promise<{ results: Record<string, CheckResult>; checkedAt: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("proof");
  const entries = await Promise.all(EVIDENCE.filter((e) => e.check).map(async (e) => [e.id, await run(e.check!)] as const));
  return { results: Object.fromEntries(entries), checkedAt: Math.floor(Date.now() / 1000) };
}
