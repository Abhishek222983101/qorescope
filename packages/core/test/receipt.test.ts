import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson, receiptHash, tamper } from "../src";

const fx = JSON.parse(readFileSync(new URL("../fixtures/receipt-bergwacht-1-5.json", import.meta.url), "utf8")) as { receipt: Record<string, unknown>; result: { valid: boolean; checks: Record<string, boolean> } };

describe("receipt helpers", () => {
  it("canonical JSON sorts keys and drops whitespace", () => {
    expect(canonicalJson({ b: 1, a: { d: [2, 1], c: "x" } })).toBe('{"a":{"c":"x","d":[2,1]},"b":1}');
  });
  it("hash is stable, 32 bytes of hex, and key-order independent", () => {
    const h = receiptHash(fx.receipt);
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    const reordered = Object.fromEntries(Object.entries(fx.receipt).reverse());
    expect(receiptHash(reordered)).toBe(h);
  });
  it("tampering one nibble changes the hash and exactly one character", () => {
    const t = tamper(fx.receipt as { stateRoot: string });
    expect(t.receipt.stateRoot).not.toBe(fx.receipt.stateRoot);
    expect(t.receipt.stateRoot).toHaveLength(String(fx.receipt.stateRoot).length);
    let diff = 0;
    for (let i = 0; i < t.receipt.stateRoot.length; i++) if (t.receipt.stateRoot[i] !== String(fx.receipt.stateRoot)[i]) diff++;
    expect(diff).toBe(1);
    expect(receiptHash(t.receipt)).not.toBe(receiptHash(fx.receipt));
  });
  it("recorded live receipt was valid with all six checks", () => {
    expect(fx.result.valid).toBe(true);
    expect(Object.values(fx.result.checks)).toEqual([true, true, true, true, true, true]);
  });
});
