import { describe, expect, it } from "vitest";
import { createChain } from "../src";

/** A fake REST: `total` matching transactions served `limit` at a time, like /cosmos/tx/v1beta1/txs. */
function fakeChain(total: number) {
  const fetchImpl = (async (url: string) => {
    const u = new URL(url);
    const page = Number(u.searchParams.get("page"));
    const limit = Number(u.searchParams.get("limit"));
    const from = (page - 1) * limit;
    const n = Math.max(0, Math.min(limit, total - from));
    const tx_responses = Array.from({ length: n }, (_, i) => ({ txhash: `H${from + i}`, height: String(1000 + from + i), code: 0, events: [] }));
    return new Response(JSON.stringify({ tx_responses, txs: tx_responses.map(() => ({})), total: String(total) }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return createChain({ rps: 100_000, fetchImpl, baseUrl: "https://fake.test" });
}
const drain = async (c: ReturnType<typeof fakeChain>, opts: { maxPages?: number } = {}) => {
  let n = 0;
  for await (const page of c.iterateTxs("q", opts)) n += page.length;
  return n;
};

describe("iterateTxs", () => {
  it("reads every page of a long result, including a final short page", async () => {
    expect(await drain(fakeChain(33_160))).toBe(33_160);
  });
  it("reads an exact multiple of the page size and an empty result", async () => {
    expect(await drain(fakeChain(300))).toBe(300);
    expect(await drain(fakeChain(0))).toBe(0);
  });
  it("throws instead of reporting a cut-off read as complete (the 20,000-transaction bug)", async () => {
    await expect(drain(fakeChain(33_160), { maxPages: 200 })).rejects.toThrow(/cut off after 200 pages/);
  });
  it("does not throw when the cap is exactly enough", async () => {
    expect(await drain(fakeChain(500), { maxPages: 5 })).toBe(500);
  });
});
