import { describe, expect, it } from "vitest";
import { CHAIN_ID, EVM_CHAIN_ID, MSG_DOMAIN, PQC_KEY_STATUS_PRECOMPILE, PQC_VERIFY_PRECOMPILE, uqorToQor } from "../src";

describe("constants", () => {
  it("matches CANON", () => {
    expect(CHAIN_ID).toBe("qorechain-diana");
    expect(EVM_CHAIN_ID).toBe(9800);
    expect(MSG_DOMAIN).toBe("qorechain-msg-v1|");
  });
  it("precompile addresses are lowercase 20-byte hex", () => {
    for (const a of [PQC_VERIFY_PRECOMPILE, PQC_KEY_STATUS_PRECOMPILE]) {
      expect(a).toMatch(/^0x[0-9a-f]{40}$/);
    }
    expect(PQC_VERIFY_PRECOMPILE.endsWith("a01")).toBe(true);
    expect(PQC_KEY_STATUS_PRECOMPILE.endsWith("a02")).toBe(true);
  });
  it("formats uqor as QOR", () => {
    expect(uqorToQor(100_000_000n)).toBe("100");
    expect(uqorToQor("250000")).toBe("0.25");
    expect(uqorToQor(8_450_000)).toBe("8.45");
  });
});
