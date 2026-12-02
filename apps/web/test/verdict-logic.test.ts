import { describe, expect, it } from "vitest";
import { checkFeeTx, DRAFT_TTL_SEC, evmFromQor, isQorAddress, memoFor, REFUSALS, REFUSAL_TEXT, walletError } from "../src/lib/verdict-logic";

const FROM = "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh";
const TO = "qor1xyrrcmv5x5da80jc6nwgfax9e4d8tl4j2zehk7";
const ID = "0b5a2f3e-1111-4222-8333-444455556666";
const want = { from: FROM, to: TO, minUqor: 250_000n, memo: memoFor(ID), notBefore: 1_796_000_000 };
const send = (over: Record<string, unknown> = {}) => ({ "@type": "/cosmos.bank.v1beta1.MsgSend", from_address: FROM, to_address: TO, amount: [{ denom: "uqor", amount: "250000" }], ...over });
const tx = (msgs: unknown[] = [send()], memo = memoFor(ID)) => ({ body: { messages: msgs, memo } });
const ok = { code: 0, timestamp: "2026-12-02T14:00:00Z" }; // 1796220000

describe("addresses", () => {
  it("converts the owner and publisher qor1 addresses to the 0x forms we hold on record", () => {
    expect(evmFromQor(FROM)).toBe("0x1295aeb490596d39c7ffdd23265b497d9d79d17b");
    expect(evmFromQor(TO)).toBe("0x31063c6d94351bd3be58d4dc84f4c5cd5a75feb2");
  });
  it.each(["", "qor1", "cosmos1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh", "0x1295aeb490596d39c7ffdd23265b497d9d79d17b", "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuX"])("rejects %j", (s) => expect(isQorAddress(s)).toBe(false));
});

describe("checkFeeTx", () => {
  it("accepts the exact payment", () => expect(checkFeeTx(ok, tx(), want)).toEqual({ ok: true, paidUqor: 250_000n }));
  it("accepts more than the fee", () => expect(checkFeeTx(ok, tx([send({ amount: [{ denom: "uqor", amount: "900000" }] })]), want)).toMatchObject({ ok: true }));
  it("accepts a payment wrapped in authz MsgExec", () => {
    expect(checkFeeTx(ok, tx([{ "@type": "/cosmos.authz.v1beta1.MsgExec", grantee: FROM, msgs: [send()] }]), want)).toMatchObject({ ok: true });
  });
  it("adds several sends together", () => {
    expect(checkFeeTx(ok, tx([send({ amount: [{ denom: "uqor", amount: "100000" }] }), send({ amount: [{ denom: "uqor", amount: "150000" }] })]), want)).toMatchObject({ ok: true, paidUqor: 250_000n });
  });
  it.each([
    ["a failed transaction", { ...ok, code: 5 }, tx(), "fee-failed"],
    ["another verdict's memo", ok, tx([send()], memoFor("ffffffff-1111-4222-8333-444455556666")), "fee-memo-mismatch"],
    ["no memo", ok, tx([send()], ""), "fee-memo-mismatch"],
    ["too little", ok, tx([send({ amount: [{ denom: "uqor", amount: "249999" }] })]), "fee-wrong-amount"],
    ["the wrong denom", ok, tx([send({ amount: [{ denom: "ufoo", amount: "999999999" }] })]), "fee-wrong-amount"],
    ["the wrong recipient", ok, tx([send({ to_address: FROM })]), "fee-wrong-payment"],
    ["the wrong sender", ok, tx([send({ from_address: TO })]), "fee-wrong-payment"],
    ["no payment message", ok, tx([{ "@type": "/cosmos.bank.v1beta1.MsgMultiSend" }]), "fee-wrong-payment"],
    ["a payment older than the draft", { ...ok, timestamp: "2026-11-30T00:00:00Z" }, tx(), "fee-too-old"],
    ["a garbage timestamp", { ...ok, timestamp: "never" }, tx(), "fee-too-old"],
  ])("refuses %s", (_n, resp, t, slug) => {
    const r = checkFeeTx(resp as never, t as never, want);
    expect(r).toMatchObject({ ok: false, slug });
  });
  it("a non-numeric amount cannot be coerced into a payment", () => {
    expect(checkFeeTx(ok, tx([send({ amount: [{ denom: "uqor", amount: "1e9" }] })]), want)).toMatchObject({ ok: false, slug: "fee-wrong-amount" });
  });
});

describe("refusals and wallet errors", () => {
  it("has a sentence for every refusal the contract can give, in contract order", () => {
    expect(REFUSALS).toHaveLength(12);
    for (const r of REFUSALS) expect(REFUSAL_TEXT[r].length).toBeGreaterThan(10);
    expect(REFUSALS[7]).toBe("BadSignature");
  });
  it("treats a declined popup as a normal outcome", () => {
    expect(walletError({ code: 4001, message: "QoreX: signature rejected" }).kind).toBe("rejected");
  });
  it("explains the wrong network with the steps to fix it", () => {
    const e = walletError(new Error("QoreX: chainId qorechain-diana must equal the wallet's active network qorechain-vladi"));
    expect(e.kind).toBe("wrong-network");
    expect(e.message).toMatch(/Developer mode/);
  });
  it("explains a missing post-quantum key", () => expect(walletError({ code: 4100, message: "pqc-key-missing" }).kind).toBe("no-key"));
  it("detects a missing wallet and a locked one", () => {
    expect(walletError(new Error("QOREX_NOT_INSTALLED")).kind).toBe("not-installed");
    expect(walletError(new Error("wallet is locked")).kind).toBe("locked");
  });
  it("a draft lasts long enough for two popups", () => expect(DRAFT_TTL_SEC).toBeGreaterThanOrEqual(600));
});
