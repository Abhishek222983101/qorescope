/**
 * pnpm verify: re-checks Qorescope's claims from a fresh clone, with no keys and no database. Reads only public endpoints.
 *   pnpm verify                      # chain claims, receipts, verdict text
 *   pnpm verify --site https://qorescope.vercel.app   # also the deployed site, API and MCP server
 * Exit code 0 only if every check passed.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createChain, tamper, verdictText, verifyReceipt } from "@qorescope/core";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const REST = process.env.QORE_REST_URL ?? "https://api-testnet.qore.host";
const EVM = process.env.QORE_EVM_RPC_URL ?? "https://evm-testnet.qore.host";
const siteArg = process.argv.indexOf("--site");
const SITE = siteArg > -1 ? process.argv[siteArg + 1] : undefined;

let failed = 0;
let passed = 0;
const row = (ok: boolean, name: string, detail = "") => {
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const getJson = async (url: string, init?: RequestInit) => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return (await r.json()) as any; // eslint-disable-line @typescript-eslint/no-explicit-any
};
const rpc = async (method: string, params: unknown[]) =>
  (await getJson(EVM, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).result;

type Check = { id: string; kind: "cosmosTx" | "evmTx" | "contract" | "pqcAccount"; hash?: string; address?: string; hybrid?: boolean; proven?: boolean; what: string };

async function chainClaims() {
  console.log("\n# Claims on chain (docs/evidence/checks.json)");
  const checks = JSON.parse(readFileSync(join(root, "docs/evidence/checks.json"), "utf8")) as Check[];
  for (const c of checks) {
    const label = `${c.id} ${c.what}`;
    try {
      if (c.kind === "cosmosTx") {
        const r = (await getJson(`${REST}/cosmos/tx/v1beta1/txs/${c.hash}`)).tx_response;
        if (Number(r.code) !== 0) throw new Error(`tx code ${r.code}`);
        if (c.hybrid) {
          const st = r.events.find((e: any) => e.type === "pqc_hybrid_verify")?.attributes.find((a: any) => a.key === "status")?.value; // eslint-disable-line @typescript-eslint/no-explicit-any
          if (st !== "verified") throw new Error("no verified pqc_hybrid_verify event");
        }
        row(true, label, `block ${r.height}`);
      } else if (c.kind === "evmTx") {
        const rc = await rpc("eth_getTransactionReceipt", [c.hash]);
        row(rc?.status === "0x1", label, rc ? `EVM block ${parseInt(rc.blockNumber, 16)}` : "not found");
      } else if (c.kind === "contract") {
        const code = String(await rpc("eth_getCode", [c.address, "latest"])).toLowerCase();
        row(code.includes("0000000000000000000000000000000000000a01") && code.includes("0000000000000000000000000000000000000a02"), label, `${(code.length - 2) / 2} bytes`);
      } else {
        const a = (await getJson(`${REST}/qorechain/pqc/v1/account/${c.address}`)).account;
        row(Boolean(a) && (!c.proven || a.possession_proven === true), label);
      }
    } catch (e) {
      row(false, label, (e as Error).message);
    }
  }
}

async function receipts() {
  console.log("\n# Settlement receipts re-verified against live chain state");
  const chain = createChain({ rps: 3 });
  for (const [file, name] of [["receipt-bergwacht-1-5.json", "bergwacht-1 batch 5"], ["receipt-wicketgate-pay-1.json", "wicketgate-pay batch 1"]] as const) {
    try {
      const receipt = (JSON.parse(readFileSync(join(root, "packages/core/fixtures", file), "utf8")) as { receipt: never }).receipt;
      const ok = await verifyReceipt(chain, receipt, { rollupBatchCount: 9 });
      const passedChecks = Object.values(ok.result.checks).filter(Boolean).length;
      row(ok.result.valid && passedChecks === 6, `${name}: genuine receipt passes`, `${passedChecks} of 6 checks`);
      const bad = await verifyReceipt(chain, tamper(receipt).receipt, { rollupBatchCount: 9 });
      const badPassed = Object.values(bad.result.checks).filter(Boolean).length;
      row(!bad.result.valid && badPassed === 1, `${name}: one changed digit fails`, `${6 - badPassed} of 6 checks fail, reason: ${(bad.result.reason ?? "").slice(0, 70)}`);
    } catch (e) {
      row(false, `${name}: receipt check`, (e as Error).message);
    }
  }
}

function verdictVectors() {
  console.log("\n# Verdict text: TypeScript matches the vectors the Solidity contract is tested against");
  const vectors = JSON.parse(readFileSync(join(root, "packages/core/fixtures/verdict-vectors.json"), "utf8")) as Record<string, string>[];
  const bad = vectors.filter((v) => verdictText({ rollupId: v.rollupId!, batch: BigInt(v.batch!), verdict: v.verdict as "VALID" | "INVALID", receiptHash: v.receiptHash!, signer: v.signer!, nonce: BigInt(v.nonce!), issuedAt: BigInt(v.issuedAt!), expiresAt: BigInt(v.expiresAt!) }) !== v.text);
  row(vectors.length > 0 && bad.length === 0, `${vectors.length} verdict vectors reproduce byte for byte`);
}

async function site(base: string) {
  console.log(`\n# Deployed site ${base}`);
  try {
    const h = await getJson(`${base}/api/health`);
    row(h.ok === true, "health: data is fresh", `${h.rollups} rollups, ${h.ageSec}s old`);
    const r = await getJson(`${base}/api/v1/rollups`);
    row(r.rollups.length >= 27 && r.methodVersion === "m1", "rollups API", `${r.rollups.length} rollups, method ${r.methodVersion}`);
    const o = await getJson(`${base}/api/openapi.json`);
    row(o.openapi === "3.1.0" && Object.keys(o.paths).length >= 20, "OpenAPI 3.1", `${Object.keys(o.paths).length} paths`);
    const m = await getJson(`${base}/api/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
    row(m.result.tools.length === 5, "MCP server lists five tools", m.result.tools.map((t: any) => t.name).join(", ")); // eslint-disable-line @typescript-eslint/no-explicit-any
    const rec = await getJson(`${base}/api/v1/receipts/bergwacht-1/5`);
    row(rec.valid === true, "live receipt check through the API", `${Object.values(rec.checks).filter(Boolean).length} of 6`);
    const p = await fetch(`${base}/proof`);
    row(p.ok, "proof page");
  } catch (e) {
    row(false, "deployed site", (e as Error).message);
  }
}

await chainClaims();
await receipts();
verdictVectors();
if (SITE) await site(SITE);
console.log(`\n${failed === 0 ? "ALL PASSED" : "FAILED"}: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
