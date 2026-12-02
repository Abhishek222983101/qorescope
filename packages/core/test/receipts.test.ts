import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@qorechain/rdk", async (orig) => {
  const real = await orig<typeof import("@qorechain/rdk")>();
  return { ...real, verifySettlementReceipt: vi.fn(), buildSettlementReceipt: vi.fn() };
});

import { buildSettlementReceipt, verifySettlementReceipt } from "@qorechain/rdk";
import { checkReceipt, ReceiptInputSchema, tamper, verifyReceipt, type Chain } from "../src";

const fx = JSON.parse(readFileSync(new URL("../fixtures/receipt-bergwacht-1-5.json", import.meta.url), "utf8")) as { receipt: Record<string, unknown> };
const receipt = fx.receipt as never;
const chain = { rdk: { id: "full" }, rdkLatest: { id: "latest" } } as unknown as Chain;
const ok = { valid: true, mode: "chain", checks: { rollupLayerBinding: true, batchStateRoot: true, anchorOnChain: true, creatorAuthority: true, pqcSignature: true, chainBinding: true } };
const bad = { valid: false, mode: "chain", checks: { ...ok.checks, anchorOnChain: false, pqcSignature: false }, reason: "no anchor matches" };
const verify = vi.mocked(verifySettlementReceipt);
const build = vi.mocked(buildSettlementReceipt);
beforeEach(() => { verify.mockReset(); build.mockReset(); });

describe("ReceiptInputSchema", () => {
  it("accepts a real receipt", () => expect(ReceiptInputSchema.safeParse(fx.receipt).success).toBe(true));
  it("accepts the tampered copy: tampering must reach the verifier, not be blocked by the schema", () => {
    expect(ReceiptInputSchema.safeParse(tamper(fx.receipt as { stateRoot: string }).receipt).success).toBe(true);
  });
  it.each([
    ["an extra field", { ...fx.receipt, admin: true }],
    ["a non-hex root", { ...fx.receipt, stateRoot: "zz" + "0".repeat(62) }],
    ["a bad rollup id", { ...fx.receipt, rollupId: "x'; drop table" }],
    ["a fractional height", { ...fx.receipt, layerHeight: 1.5 }],
    ["an unknown version", { ...fx.receipt, version: 9 }],
    ["an oversized signature", { ...fx.receipt, pqcSignature: "a".repeat(12_001) }],
    ["a missing field", (({ creator, ...rest }) => rest)(fx.receipt as Record<string, unknown>)],
  ])("rejects %s", (_n, body) => expect(ReceiptInputSchema.safeParse(body).success).toBe(false));
});

describe("verifyReceipt", () => {
  it("stops at the cheap latest-anchor check when it validates", async () => {
    verify.mockResolvedValueOnce(ok as never);
    const r = await verifyReceipt(chain, receipt, { rollupBatchCount: 9 });
    expect(r.result.valid).toBe(true);
    expect(r.via).toBe("latest-anchor");
    expect(verify).toHaveBeenCalledTimes(1);
    expect(verify.mock.calls[0]![1]).toEqual({ client: chain.rdkLatest });
  });
  it("retries against the full history on a small layer before saying NOT VALID", async () => {
    verify.mockResolvedValueOnce(bad as never).mockResolvedValueOnce(ok as never);
    const r = await verifyReceipt(chain, receipt, { rollupBatchCount: 9 });
    expect(r.via).toBe("full-history");
    expect(r.result.valid).toBe(true);
    expect(verify.mock.calls[1]![1]).toEqual({ client: chain.rdk });
  });
  it("does not read the huge anchor history of a big layer", async () => {
    verify.mockResolvedValueOnce(bad as never);
    const r = await verifyReceipt(chain, receipt, { rollupBatchCount: 3829 });
    expect(r.result.valid).toBe(false);
    expect(verify).toHaveBeenCalledTimes(1);
  });
  it("reports NOT VALID with the reason when a tampered receipt fails both ways", async () => {
    verify.mockResolvedValue(bad as never);
    const r = await verifyReceipt(chain, tamper(fx.receipt as { stateRoot: string }).receipt as never, { rollupBatchCount: 9 });
    expect(r.result).toMatchObject({ valid: false, reason: "no anchor matches" });
    expect(r.result.checks.anchorOnChain).toBe(false);
  });
  it("never throws: an error becomes valid:false with all checks false", async () => {
    verify.mockRejectedValueOnce(new Error("chain unreachable"));
    const r = await verifyReceipt(chain, receipt);
    expect(r.result.valid).toBe(false);
    expect(Object.values(r.result.checks).every((v) => v === false)).toBe(true);
    expect(r.result.reason).toBe("chain unreachable");
  });
});

describe("checkReceipt", () => {
  it("builds then verifies on the latest-anchor client", async () => {
    build.mockResolvedValueOnce(receipt);
    verify.mockResolvedValueOnce(ok as never);
    const r = await checkReceipt(chain, "bergwacht-1", 5, { rollupBatchCount: 9 });
    expect(r).toMatchObject({ ok: true, via: "latest-anchor" });
    expect(build.mock.calls[0]![0]).toBe(chain.rdkLatest);
  });
  it("says history-too-large instead of reading a huge layer", async () => {
    build.mockRejectedValueOnce(new Error("no anchor commits batch 7's state root yet"));
    const r = await checkReceipt(chain, "sealed-scouts-1", 7, { rollupBatchCount: 3829 });
    expect(r).toMatchObject({ ok: false, kind: "history-too-large" });
    expect(build).toHaveBeenCalledTimes(1);
  });
  it("falls back to full history on a small layer, then reports no-anchor if still missing", async () => {
    build.mockRejectedValue(new Error("no anchor commits batch 7's state root yet"));
    const r = await checkReceipt(chain, "bergwacht-1", 7, { rollupBatchCount: 9 });
    expect(r).toMatchObject({ ok: false, kind: "no-anchor" });
    expect(build).toHaveBeenCalledTimes(2);
  });
  it("classifies other failures as upstream", async () => {
    build.mockRejectedValueOnce(new Error("REST GET failed: 429"));
    expect(await checkReceipt(chain, "x", 1)).toMatchObject({ ok: false, kind: "upstream" });
  });
});
