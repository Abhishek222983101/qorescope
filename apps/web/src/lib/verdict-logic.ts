/**
 * Pure rules of the verdict flow, kept free of I/O so each one can be tested exactly.
 * The server calls these; nothing here trusts anything a client says about a transaction.
 */
import { fromBech32 } from "@cosmjs/encoding";

/** How long a draft stays signable. Covers two wallet popups with margin. */
export const DRAFT_TTL_SEC = 900;
export const MEMO_PREFIX = "qorescope:v1:";
export const memoFor = (draftId: string) => `${MEMO_PREFIX}${draftId}`;

/** qor1… → the account's 0x address, lowercase. Throws unless it is a 20-byte `qor` address. */
export function evmFromQor(address: string): string {
  const { prefix, data } = fromBech32(address, 100); // explicit limit: the default (Infinity) is rejected by the newer bech32 library
  if (prefix !== "qor") throw new TypeError("not a qor1 address");
  if (data.length !== 20) throw new TypeError("a qor1 account address is 20 bytes");
  return "0x" + Buffer.from(data).toString("hex");
}

export const isQorAddress = (s: string): boolean => {
  try {
    evmFromQor(s);
    return true;
  } catch {
    return false;
  }
};

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" && !Array.isArray(v) ? (v as Json) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export interface FeeExpectation {
  from: string;
  to: string;
  minUqor: bigint;
  memo: string;
  /** The draft's creation time (epoch s): a payment made earlier cannot be for it. */
  notBefore: number;
}

export type FeeCheck = { ok: true; paidUqor: bigint } | { ok: false; slug: "fee-failed" | "fee-wrong-payment" | "fee-wrong-amount" | "fee-memo-mismatch" | "fee-too-old"; detail: string };

/** Walks a decoded transaction's messages, including those wrapped in authz MsgExec. */
function* messages(tx: Json): Generator<Json> {
  for (const m of arr(obj(tx.body).messages)) {
    const o = obj(m);
    if (o["@type"] === "/cosmos.authz.v1beta1.MsgExec") for (const inner of arr(o.msgs)) yield obj(inner);
    else yield o;
  }
}

/**
 * Decides whether a transaction is the fee for one specific draft: it succeeded, it sent QOR from the signer to the
 * publisher, the amount is enough, the memo names this draft, and it was made after the draft existed.
 */
export function checkFeeTx(txResponse: Json, tx: Json, want: FeeExpectation): FeeCheck {
  if (Number(txResponse.code ?? 1) !== 0) return { ok: false, slug: "fee-failed", detail: "That transaction did not succeed on chain." };
  const memo = String(obj(tx.body).memo ?? "");
  if (memo !== want.memo) return { ok: false, slug: "fee-memo-mismatch", detail: "The transaction's memo does not name this verdict, so it cannot be used for it." };
  let paid = 0n;
  let sawSend = false;
  for (const m of messages(tx)) {
    if (m["@type"] !== "/cosmos.bank.v1beta1.MsgSend") continue;
    if (m.from_address !== want.from || m.to_address !== want.to) continue;
    sawSend = true;
    for (const c of arr(m.amount)) {
      const coin = obj(c);
      if (coin.denom === "uqor" && /^\d+$/.test(String(coin.amount))) paid += BigInt(String(coin.amount));
    }
  }
  if (!sawSend) return { ok: false, slug: "fee-wrong-payment", detail: "The transaction is not a payment from your account to Qorescope's publisher." };
  if (paid < want.minUqor) return { ok: false, slug: "fee-wrong-amount", detail: `The fee is ${want.minUqor} uqor; the transaction paid ${paid}.` };
  const at = Math.floor(new Date(String(txResponse.timestamp)).getTime() / 1000);
  if (!Number.isFinite(at) || at < want.notBefore - 30) return { ok: false, slug: "fee-too-old", detail: "That payment was made before this verdict was drafted." };
  return { ok: true, paidUqor: paid };
}

/** The reasons the contract can refuse, in the contract's enum order (Attestations.Refusal). */
export const REFUSALS = ["None", "Expired", "NotYetValid", "BadNonce", "KeyNotRegistered", "PossessionNotProven", "WrongAlgorithm", "BadSignature", "AlreadyPublished", "BadVerdict", "BadRollupId", "PrecompileUnavailable"] as const;
export type RefusalName = (typeof REFUSALS)[number];

/** A sentence a person can act on, for each refusal. */
export const REFUSAL_TEXT: Record<RefusalName, string> = {
  None: "No reason was given.",
  Expired: "The verdict expired before it reached the chain. Start again.",
  NotYetValid: "The verdict is dated in the future. Check your device's clock and start again.",
  BadNonce: "Another verdict from your account was published first. Start again.",
  KeyNotRegistered: "Your account has no post-quantum key registered yet. Send one transaction from QoreX, then start again.",
  PossessionNotProven: "Your account's post-quantum key was registered without proof of possession, which this contract requires.",
  WrongAlgorithm: "Your account's key is not ML-DSA-87.",
  BadSignature: "The signature does not match the verdict text.",
  AlreadyPublished: "You have already published a verdict for this batch.",
  BadVerdict: "The verdict must be VALID or INVALID.",
  BadRollupId: "The rollup id is not valid.",
  PrecompileUnavailable: "The chain's post-quantum verifier could not be reached. Try again in a moment.",
};

/** What a wallet error means for the person using it. Codes follow the QoreX docs (EIP-1193 style). */
export function walletError(e: unknown): { kind: "rejected" | "not-installed" | "wrong-network" | "no-key" | "locked" | "other"; message: string } {
  const code = Number((e as { code?: unknown })?.code);
  const text = String((e as { message?: unknown })?.message ?? e);
  if (code === 4001 || /rejected|denied|declined|closed/i.test(text)) return { kind: "rejected", message: "You declined in QoreX. Nothing was sent. You can try again." };
  if (/QOREX_NOT_INSTALLED|not installed/i.test(text)) return { kind: "not-installed", message: "QoreX is not installed in this browser." };
  if (/active network|must equal|unsupported chain|wallet's active|network/i.test(text) && /qorechain-(diana|vladi)/i.test(text)) return { kind: "wrong-network", message: "QoreX is on a different network. Open QoreX, click its version number seven times to reveal Developer mode, and switch to the testnet (qorechain-diana)." };
  if (code === 4100 && /pqc-key-missing|post-quantum key/i.test(text)) return { kind: "no-key", message: "This QoreX account has no post-quantum key yet. Send one small transaction from QoreX first, then try again." };
  if (/locked|password/i.test(text)) return { kind: "locked", message: "QoreX is locked. Unlock it and try again." };
  return { kind: "other", message: text.length < 200 ? text : "QoreX reported an error. Try again." };
}
