import { describe, expect, it, vi } from "vitest";
import { verifyLogin } from "../src/lib/auth-verify";

const base = { rest: "r", chainId: "c", signer: "qor1x", data: "m" };
const hybrid = { signatureType: "ml-dsa-87-hybrid", classical: { keyType: "eth_secp256k1", publicKey: "pk", signature: "s" }, pq: { algorithmId: 1, signature: "p" } } as never;
const err = (code: string) => Object.assign(new Error(code), { code });

describe("verifyLogin", () => {
  it("passes a signature the chain accepts, untouched", async () => {
    const v = vi.fn().mockResolvedValue({ possessionProven: true });
    expect(await verifyLogin({ ...base, signature: hybrid }, v)).toEqual({ possessionProven: true, classicalOnly: false });
    expect(v).toHaveBeenCalledTimes(1);
  });
  it("an account with no key on chain is verified on its classical half alone", async () => {
    const v = vi.fn().mockRejectedValueOnce(err("KEY_NOT_REGISTERED")).mockResolvedValueOnce({ possessionProven: false });
    expect(await verifyLogin({ ...base, signature: hybrid }, v)).toEqual({ possessionProven: false, classicalOnly: true });
    const second = v.mock.calls[1]![0];
    expect(second.signature.signatureType).toBe("secp256k1");
    expect(second.signature.pq).toBeUndefined();
  });
  it("if the classical half is also bad, that is still a failure", async () => {
    const v = vi.fn().mockRejectedValueOnce(err("KEY_NOT_REGISTERED")).mockRejectedValueOnce(err("BAD_CLASSICAL_SIGNATURE"));
    await expect(verifyLogin({ ...base, signature: hybrid }, v)).rejects.toMatchObject({ code: "BAD_CLASSICAL_SIGNATURE" });
  });
  it.each(["BAD_PQ_SIGNATURE", "BAD_CLASSICAL_SIGNATURE", "ADDRESS_MISMATCH"])("a %s is never downgraded", async (code) => {
    const v = vi.fn().mockRejectedValue(err(code));
    await expect(verifyLogin({ ...base, signature: hybrid }, v)).rejects.toMatchObject({ code });
    expect(v).toHaveBeenCalledTimes(1);
  });
  it("a classical-only signature that fails is not retried", async () => {
    const v = vi.fn().mockRejectedValue(err("KEY_NOT_REGISTERED"));
    const classical = { signatureType: "secp256k1", classical: { keyType: "eth_secp256k1", publicKey: "pk", signature: "s" } } as never;
    await expect(verifyLogin({ ...base, signature: classical }, v)).rejects.toMatchObject({ code: "KEY_NOT_REGISTERED" });
    expect(v).toHaveBeenCalledTimes(1);
  });
});
