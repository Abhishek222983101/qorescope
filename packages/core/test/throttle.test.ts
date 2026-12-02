import { describe, expect, it } from "vitest";
import { createThrottledFetch } from "../src";

describe("throttled fetch", () => {
  it("retries 429 then succeeds, honouring Retry-After", async () => {
    let n = 0;
    const f = createThrottledFetch({
      rps: 1000,
      fetchImpl: (async () => {
        n++;
        return n < 3 ? new Response("slow down", { status: 429, headers: { "retry-after": "0" } }) : new Response("ok");
      }) as typeof fetch,
    });
    const res = await f("https://example.test/x");
    expect(await res.text()).toBe("ok");
    expect(f.stats).toMatchObject({ requests: 3, retries: 2, http429: 2 });
  });

  it("spaces requests by the configured rate", async () => {
    const f = createThrottledFetch({ rps: 20, fetchImpl: (async () => new Response("ok")) as typeof fetch });
    const t0 = Date.now();
    await Promise.all([f("https://a.test"), f("https://a.test"), f("https://a.test")]);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(90);
  });

  it("gives up after retries and returns the last 5xx", async () => {
    const f = createThrottledFetch({ rps: 1000, retries: 1, fetchImpl: (async () => new Response("e", { status: 503, headers: { "retry-after": "0" } })) as typeof fetch });
    expect((await f("https://a.test")).status).toBe(503);
  });
});
