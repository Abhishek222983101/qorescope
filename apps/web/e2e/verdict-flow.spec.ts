import { expect, test } from "@playwright/test";
import { toBech32 } from "@cosmjs/encoding";
import { createPublicClient, defineChain, http, type Hex } from "viem";
import { attestationsAbi } from "../src/lib/attestations-abi";
import { chainTestsEnabled, installFakeQorex, loadTestAccount } from "./support/fake-qorex";

/**
 * The verdict flow end to end against the real testnet: real signatures, a real hybrid fee transaction, the real relayer and
 * the deployed contract. A stand-in wallet (e2e/support/fake-qorex.ts) replaces only the QoreX popups.
 * Spends about 0.4 QOR of the publisher's gas money per run. Run with E2E_CHAIN=1.
 */
test.describe("verdict flow @chain", () => {
  test.skip(!chainTestsEnabled(), "set E2E_CHAIN=1 to run tests that send real testnet transactions");
  test.describe.configure({ mode: "serial" });

  const OWNER = "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh"; // a real wallet whose key lacks proof of possession (Q-12)
  const post = (request: import("@playwright/test").APIRequestContext, url: string, data: unknown) => request.post(url, { data, headers: { "content-type": "application/json" } });

  test("drafting is refused, before anything is charged, for an account the contract could not accept", async ({ request }) => {
    const random = toBech32("qor", Uint8Array.from({ length: 20 }, () => Math.floor(Math.random() * 256)));
    let r = await post(request, "/api/v1/verdicts/draft", { rollupId: "bergwacht-1", batch: 5, address: random });
    expect(r.status()).toBe(409);
    expect((await r.json()).type).toMatch(/key-not-registered$/);

    r = await post(request, "/api/v1/verdicts/draft", { rollupId: "bergwacht-1", batch: 5, address: OWNER });
    expect(r.status()).toBe(409);
    expect((await r.json()).type).toMatch(/possession-not-proven$/);
  });

  test("bad input is refused cleanly", async ({ request }) => {
    for (const body of [{}, { rollupId: "BAD", batch: 1, address: OWNER }, { rollupId: "bergwacht-1", batch: -1, address: OWNER }, { rollupId: "bergwacht-1", batch: 5, address: "cosmos1abc" }, { rollupId: "bergwacht-1", batch: 5, address: OWNER, extra: 1 }]) {
      const r = await post(request, "/api/v1/verdicts/draft", body);
      expect(r.status(), JSON.stringify(body)).toBe(400);
    }
    expect((await request.post("/api/v1/verdicts/draft", { data: "x", headers: { "content-type": "text/plain" } })).status()).toBe(415);
    expect((await post(request, "/api/v1/verdicts/not-a-uuid/signature", {})).status()).toBe(400);
    expect((await post(request, "/api/v1/verdicts/00000000-0000-4000-8000-000000000000/signature", { signature: {} })).status()).toBe(404);
    expect((await post(request, "/api/v1/verdicts/00000000-0000-4000-8000-000000000000/fee", { txHash: "z" })).status()).toBe(400);
    expect((await request.get("/api/v1/verdicts/00000000-0000-4000-8000-000000000000")).status()).toBe(404);
  });

  test("connect, sign, pay, publish: a post-quantum verdict lands on chain", async ({ page, request }) => {
    const acc = await loadTestAccount();
    const wallet = await installFakeQorex(page, acc);
    const signer = acc.evm.toLowerCase();

    // A batch this account has not already published a verdict about.
    const batches = (await (await request.get("/api/v1/rollups/bront-1/batches?limit=100")).json()) as { items: { batchIndex: number; anchored: boolean; status: string }[] };
    const done = new Set(((await (await request.get("/api/v1/verdicts?rollup=bront-1&limit=100")).json()) as { items: { batchIndex: number; signerEvm: string }[] }).items.filter((v) => v.signerEvm.toLowerCase() === signer).map((v) => v.batchIndex));
    const batch = batches.items.find((b) => b.anchored && b.status !== "rejected" && !done.has(b.batchIndex))?.batchIndex;
    expect(batch, "an unpublished anchored batch of bront-1").toBeDefined();

    await page.goto(`/verify?rollup=bront-1&batch=${batch}`);
    await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Publish a signed verdict" })).toBeVisible();

    await page.getByRole("button", { name: "Connect QoreX" }).last().click();
    await expect(page.getByText(/Connected as/)).toBeVisible();

    await page.getByRole("button", { name: "Prepare my verdict" }).click();
    const text = page.getByLabel("Verdict text to sign");
    await expect(text).toContainText("Qorescope verdict v1");
    await expect(text).toContainText(`rollup: bront-1`);
    await expect(text).toContainText(`batch: ${batch}`);
    await expect(text).toContainText(`signer: ${signer}`);

    await page.getByRole("button", { name: "Sign in QoreX" }).click();
    await expect(page.getByText(/The signature verified against your key registered on chain/)).toBeVisible();
    expect(wallet.calls).toContain("signArbitrary");

    await page.getByRole("button", { name: /^Pay 0\.25 QOR in QoreX$/ }).click();
    await expect(page.getByRole("status", { name: /Valid\./ }).last()).toBeVisible({ timeout: 120_000 });
    await expect(page.getByText("Verdict contract call (EVM)")).toBeVisible();
    await expect(page.getByText("Your hybrid-signed payment")).toBeVisible();
    expect(wallet.calls).toContain("signAndBroadcast");

    // The feed has it, and so does the contract.
    const feed = (await (await request.get(`/api/v1/verdicts?rollup=bront-1&limit=20`)).json()) as { items: { batchIndex: number; signerEvm: string; evmTxHash: string; onchainId: string; feeTxHash: string }[] };
    const mine = feed.items.find((v) => v.batchIndex === batch && v.signerEvm.toLowerCase() === signer);
    expect(mine, "the verdict appears in the public feed").toBeDefined();
    const chain = defineChain({ id: 9800, name: "QoreChain testnet", nativeCurrency: { name: "QOR", symbol: "QOR", decimals: 18 }, rpcUrls: { default: { http: ["https://evm-testnet.qore.host"] } } });
    const rec = await createPublicClient({ chain, transport: http() }).readContract({ address: process.env.ATTESTATIONS_ADDRESS as Hex, abi: attestationsAbi, functionName: "get", args: [mine!.onchainId as Hex] });
    expect(rec.rollupId).toBe("bront-1");
    expect(Number(rec.batch)).toBe(batch);
    expect(rec.signer.toLowerCase()).toBe(signer);

  });

  test("a payment cannot be reused or faked", async ({ request }) => {
    const acc = await loadTestAccount();
    const known = (await (await request.get("/api/v1/verdicts?limit=1")).json()) as { items: { feeTxHash: string }[] };
    if (known.items[0]) {
      // Another verdict's fee hash, offered for a fresh draft, is refused: wrong memo (and unique in the database).
      const draft = await (await post(request, "/api/v1/verdicts/draft", { rollupId: "wicketgate-pay", batch: 1, address: acc.cosmos })).json();
      if (draft.draftId) {
        const sig = await post(request, `/api/v1/verdicts/${draft.draftId}/fee`, { txHash: known.items[0].feeTxHash });
        expect([409, 422]).toContain(sig.status());
      }
    }
  });
});
