import { shake256 } from "@qorechain/pqc";

/** Canonical JSON: keys sorted recursively, no whitespace. The hash input must be reproducible by anyone. */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

/** SHAKE-256 with a 32-byte output over the canonical receipt JSON, lowercase hex. */
export function receiptHash(receipt: unknown): string {
  const bytes = shake256(new TextEncoder().encode(canonicalJson(receipt)), 32);
  return Buffer.from(bytes).toString("hex");
}

/** Flip one hex nibble of a field (default: stateRoot). Used by the tamper demo and its tests. */
export function tamper<T extends Record<string, unknown>>(receipt: T, field: keyof T & string = "stateRoot" as keyof T & string): { receipt: T; index: number; from: string; to: string } {
  const value = String(receipt[field]);
  const i = value.length - 1;
  const from = value[i]!;
  const to = from === "0" ? "1" : "0";
  return { receipt: { ...receipt, [field]: value.slice(0, i) + to }, index: i, from, to };
}
