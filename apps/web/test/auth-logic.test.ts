import { describe, expect, it } from "vitest";
import { buildMessage, checkMessage, NONCE_TTL_SEC, sameOrigin } from "../src/lib/auth-logic";

const ADDR = "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh";
const HOST = "qorescope.vercel.app";
const NOW = 1_796_220_000;
const msg = (over: Partial<Parameters<typeof buildMessage>[0]> = {}) => buildMessage({ host: HOST, origin: `https://${HOST}`, address: ADDR, chainId: "qorechain-diana", nonce: "a1b2c3d4e5f60718293a4b5c", now: NOW, ...over });
const want = { host: HOST, chainId: "qorechain-diana", now: NOW + 5 };

describe("sign-in message", () => {
  it("round-trips and says what it is for", () => {
    const m = msg();
    expect(m).toContain(HOST);
    expect(m).toContain("does not send a transaction");
    const c = checkMessage(m, want);
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.fields.address).toBe(ADDR);
  });
  it.each([
    ["another website", msg({ host: "evil.example" }), "wrong-domain"],
    ["another chain", msg({ chainId: "qorechain-vladi" }), "wrong-chain"],
    ["a short nonce", msg({ nonce: "abc12345" }), "bad-nonce"],
    ["not a message", "hello", "bad-message"],
  ])("refuses %s", (_n, m, slug) => expect(checkMessage(m, want)).toMatchObject({ ok: false, slug }));
  it("refuses an expired request", () => expect(checkMessage(msg(), { ...want, now: NOW + NONCE_TTL_SEC + 1 })).toMatchObject({ ok: false, slug: "expired" }));
  it("refuses a message dated in the future", () => expect(checkMessage(msg({ now: NOW + 3600 }), want)).toMatchObject({ ok: false, slug: "bad-time" }));
  it("uses http for a local origin", () => expect(msg({ host: "localhost:3100", origin: "http://localhost:3100" })).toContain("http://localhost:3100"));
});

describe("sameOrigin", () => {
  it("accepts the same host, a missing Origin (not a browser) and refuses anything else", () => {
    expect(sameOrigin(`https://${HOST}`, HOST)).toBe(true);
    expect(sameOrigin(null, HOST)).toBe(true);
    expect(sameOrigin("https://evil.example", HOST)).toBe(false);
    expect(sameOrigin("not a url", HOST)).toBe(false);
  });
});
