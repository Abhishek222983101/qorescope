import { describe, expect, it } from "vitest";
import { messagePqSignBytes, pqKeyFromSeed, pqSign, pqVerify } from "@qorechain/qoresign";
import { CHAIN_ID, parseVerdictText, signedBytes, verdictText, type VerdictFields } from "../src";

const f: VerdictFields = {
  rollupId: "bergwacht-1",
  batch: 5,
  verdict: "VALID",
  receiptHash: "0x" + "ab".repeat(32),
  signer: "0x31063c6d94351bd3be58d4dc84f4c5cd5a75feb2",
  nonce: 0,
  issuedAt: 1796216998,
  expiresAt: 1796217598,
};

describe("verdict text (CANON §5)", () => {
  it("has the exact layout: LF separated, no trailing newline", () => {
    expect(verdictText(f)).toBe(
      [
        "Qorescope verdict v1",
        "rollup: bergwacht-1",
        "batch: 5",
        "verdict: VALID",
        `receipt: 0x${"ab".repeat(32)}`,
        "signer: 0x31063c6d94351bd3be58d4dc84f4c5cd5a75feb2",
        "nonce: 0",
        "issued: 1796216998",
        "expires: 1796217598",
      ].join("\n"),
    );
    expect(verdictText(f).endsWith("\n")).toBe(false);
  });

  it("round-trips through parse", () => {
    expect(parseVerdictText(verdictText(f))).toMatchObject({ rollupId: "bergwacht-1", batch: 5n, verdict: "VALID", nonce: 0n });
  });

  it("accepts the uint64 extremes", () => {
    const big = verdictText({ ...f, batch: 2n ** 64n - 1n, nonce: 2n ** 64n - 1n });
    expect(parseVerdictText(big).batch).toBe(2n ** 64n - 1n);
  });

  it.each([
    ["uppercase hex in the receipt", { receiptHash: "0x" + "AB".repeat(32) }],
    ["short receipt", { receiptHash: "0xab" }],
    ["checksummed address", { signer: "0x31063c6d94351bD3be58D4dc84F4C5cD5a75FEb2" }],
    ["newline injected in the rollup id", { rollupId: "x\nverdict: VALID" }],
    ["uppercase rollup id", { rollupId: "Bergwacht" }],
    ["empty rollup id", { rollupId: "" }],
    ["negative batch", { batch: -1 }],
    ["batch over uint64", { batch: 2n ** 64n }],
    ["unknown verdict", { verdict: "MAYBE" as never }],
  ])("refuses %s", (_name, patch) => {
    expect(() => verdictText({ ...f, ...patch })).toThrow();
  });

  it("parse refuses anything not in canonical form", () => {
    const t = verdictText(f);
    expect(() => parseVerdictText(t + "\n")).toThrow();
    expect(() => parseVerdictText(t.replace("batch: 5", "batch: 05"))).toThrow();
    expect(() => parseVerdictText("hello")).toThrow();
  });
});

describe("spike S1: the bytes the wallet's ML-DSA-87 key signs", () => {
  const text = verdictText(f);
  it("our signedBytes equal QoreSign's messagePqSignBytes for the testnet chain id", () => {
    expect(Buffer.from(signedBytes(text)).toString("hex")).toBe(Buffer.from(messagePqSignBytes(CHAIN_ID, text)).toString("hex"));
    expect(new TextDecoder().decode(signedBytes(text)).startsWith("qorechain-msg-v1|qorechain-diana|Qorescope verdict v1\n")).toBe(true);
  });
  it("a signature over those bytes verifies, and fails for a different chain id or a changed byte", () => {
    const key = pqKeyFromSeed(new Uint8Array(32).fill(7));
    const sig = pqSign(key.secretKey, signedBytes(text));
    expect(sig).toHaveLength(4627);
    expect(key.publicKey).toHaveLength(2592);
    expect(pqVerify(key.publicKey, signedBytes(text), sig)).toBe(true);
    expect(pqVerify(key.publicKey, signedBytes(text, "qorechain-vladi"), sig)).toBe(false);
    const changed = signedBytes(text);
    changed[changed.length - 1] = changed[changed.length - 1]! ^ 1;
    expect(pqVerify(key.publicKey, changed, sig)).toBe(false);
  });
});
