/**
 * The verdict message. docs/03-SYSTEM/CANON.md §5 is the specification; contracts/src/Attestations.sol rebuilds the
 * same bytes on chain. Both are checked against fixtures/verdict-vectors.json, so they cannot drift apart.
 */
import { CHAIN_ID, MSG_DOMAIN } from "./constants";

export type VerdictLabel = "VALID" | "INVALID";
export const VERDICT_CODE: Record<VerdictLabel, 0 | 1> = { INVALID: 0, VALID: 1 };

export interface VerdictFields {
  rollupId: string;
  batch: bigint | number;
  verdict: VerdictLabel;
  /** 0x + 64 lowercase hex: SHAKE-256/32 of the canonical receipt JSON. */
  receiptHash: string;
  /** 0x + 40 lowercase hex: the signer's EVM address. */
  signer: string;
  nonce: bigint | number;
  issuedAt: bigint | number;
  expiresAt: bigint | number;
}

export const ROLLUP_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const U64_MAX = 2n ** 64n - 1n;

function u64(name: string, v: bigint | number): bigint {
  const b = BigInt(v);
  if (b < 0n || b > U64_MAX) throw new RangeError(`${name} must fit in uint64`);
  return b;
}

/** Validates every field, so a malformed value can never reach the signed text. */
export function verdictText(f: VerdictFields): string {
  if (!ROLLUP_ID_RE.test(f.rollupId)) throw new TypeError("rollupId must be lowercase letters, digits and hyphens (1 to 64)");
  if (f.verdict !== "VALID" && f.verdict !== "INVALID") throw new TypeError("verdict must be VALID or INVALID");
  if (!/^0x[0-9a-f]{64}$/.test(f.receiptHash)) throw new TypeError("receiptHash must be 0x and 64 lowercase hex characters");
  if (!/^0x[0-9a-f]{40}$/.test(f.signer)) throw new TypeError("signer must be 0x and 40 lowercase hex characters");
  return [
    "Qorescope verdict v1",
    `rollup: ${f.rollupId}`,
    `batch: ${u64("batch", f.batch)}`,
    `verdict: ${f.verdict}`,
    `receipt: ${f.receiptHash}`,
    `signer: ${f.signer}`,
    `nonce: ${u64("nonce", f.nonce)}`,
    `issued: ${u64("issuedAt", f.issuedAt)}`,
    `expires: ${u64("expiresAt", f.expiresAt)}`,
  ].join("\n");
}

/** The exact bytes the ML-DSA-87 key signs: "qorechain-msg-v1|" + chainId + "|" + text (UTF-8, no hashing). */
export function signedBytes(text: string, chainId: string = CHAIN_ID): Uint8Array {
  return new TextEncoder().encode(`${MSG_DOMAIN}${chainId}|${text}`);
}

/** Reads a verdict text back into fields. Throws unless the text is exactly what verdictText would produce. */
export function parseVerdictText(text: string): VerdictFields {
  const m = /^Qorescope verdict v1\nrollup: ([^\n]+)\nbatch: (\d+)\nverdict: (VALID|INVALID)\nreceipt: (0x[0-9a-f]{64})\nsigner: (0x[0-9a-f]{40})\nnonce: (\d+)\nissued: (\d+)\nexpires: (\d+)$/.exec(text);
  if (!m) throw new TypeError("not a Qorescope verdict v1 text");
  const f: VerdictFields = {
    rollupId: m[1]!,
    batch: BigInt(m[2]!),
    verdict: m[3] as VerdictLabel,
    receiptHash: m[4]!,
    signer: m[5]!,
    nonce: BigInt(m[6]!),
    issuedAt: BigInt(m[7]!),
    expiresAt: BigInt(m[8]!),
  };
  if (verdictText(f) !== text) throw new TypeError("verdict text is not in canonical form");
  return f;
}
