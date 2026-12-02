import "server-only";
import { batchInfo, db, saveReceipt, storedReceipt } from "@qorescope/db";
import { checkReceipt, createChain, receiptHash, verifyReceipt, type Chain, type ReceiptInputSchema } from "@qorescope/core";
import type { z } from "zod";
import { kv } from "./kv";
import { problem } from "./problem";

/** How long a checked receipt is served without touching the chain again. */
export const RECEIPT_TTL_SEC = 600;

let chain: Chain | undefined;
const rest = () => (chain ??= createChain({ rps: 4 }));
const ex = () => db() as never;

export interface ReceiptResponse {
  rollupId: string;
  batchIndex: number;
  receipt: unknown;
  receiptHash: string | null;
  valid: boolean;
  mode: string | null;
  checks: Record<string, boolean>;
  reason: string | null;
  via: string | null;
  checkedAt: number;
  cached: boolean;
  durationMs: number;
}

const key = (id: string, n: number) => `qs:receipt:${id}:${n}`;

/**
 * The settlement receipt for one batch, checked against live chain state. Order of work, cheapest first:
 * 1. the database says the batch was never anchored or was rejected (no chain call at all);
 * 2. a result from the last 10 minutes (Redis, then the database);
 * 3. a live build and six-check verification, stored for the next visitor.
 */
export async function receiptFor(rollupId: string, batch: number, fresh: boolean): Promise<ReceiptResponse | Response> {
  const t0 = Date.now();
  const info = await batchInfo(ex(), rollupId, batch);
  if (!info.rollupExists) return problem(404, "rollup-not-found", "No such rollup", `Qorescope does not track a rollup called "${rollupId}".`);
  if (!info.batchExists) return problem(404, "batch-not-found", "No such batch", `${rollupId} has no batch ${batch}.`);
  if (info.status === "rejected") return problem(422, "batch-rejected", "This batch was rejected", "A fraud challenge against it was upheld, so there is no settlement to verify.");
  if (info.anchored === false) return problem(422, "no-anchor", "This batch was never anchored", `Batch ${batch} of ${rollupId} carries no ML-DSA-87 anchor signature, so it has no settlement receipt to check.`);

  if (!fresh) {
    const r = kv();
    if (r) {
      try {
        const hit = await r.get<ReceiptResponse>(key(rollupId, batch));
        if (hit) return { ...hit, cached: true, durationMs: Date.now() - t0 };
      } catch {
        /* Redis down: fall through to the database */
      }
    }
    const row = await storedReceipt(ex(), rollupId, batch);
    const now = Math.floor(Date.now() / 1000);
    if (row && row.checks && now - row.checkedAt < RECEIPT_TTL_SEC) {
      return { rollupId, batchIndex: batch, receipt: row.receipt, receiptHash: row.receiptHash, valid: row.valid, mode: row.mode, checks: row.checks, reason: row.error, via: null, checkedAt: row.checkedAt, cached: true, durationMs: Date.now() - t0 };
    }
  }

  const out = await checkReceipt(rest(), rollupId, batch, { rollupBatchCount: info.rollupBatchCount });
  if (!out.ok) {
    if (out.kind === "history-too-large") return problem(422, "history-too-large", "Only the newest anchored batch can be checked here", out.message);
    if (out.kind === "no-anchor") return problem(422, "no-anchor", "No anchor commits this batch yet", out.message);
    return problem(503, "upstream-unavailable", "The chain could not be reached", "Try again in a few seconds.", { "retry-after": "5" });
  }
  const hash = receiptHash(out.receipt);
  const checkedAt = Math.floor(Date.now() / 1000);
  const body: ReceiptResponse = {
    rollupId,
    batchIndex: batch,
    receipt: out.receipt,
    receiptHash: hash,
    valid: out.result.valid,
    mode: out.result.mode,
    checks: out.result.checks as Record<string, boolean>,
    reason: out.result.reason ?? null,
    via: out.via,
    checkedAt,
    cached: false,
    durationMs: Date.now() - t0,
  };
  // Persist for the next visitor. A storage failure must never turn a good check into an error.
  await saveReceipt(ex(), { rollupId, batch, receipt: out.receipt, receiptHash: hash, valid: out.result.valid, mode: out.result.mode, checks: out.result.checks, error: out.result.reason ?? null }).catch((e) => console.error(JSON.stringify({ evt: "receipt-save-failed", error: String(e) })));
  try {
    await kv()?.set(key(rollupId, batch), body, { ex: RECEIPT_TTL_SEC });
  } catch {
    /* ignore */
  }
  return body;
}

/** Verify a receipt the visitor supplies (pasted, or tampered with in the UI). Nothing is stored. */
export async function verifySupplied(receipt: z.infer<typeof ReceiptInputSchema>) {
  const t0 = Date.now();
  const info = await batchInfo(ex(), receipt.rollupId, receipt.batchIndex);
  const { result, via } = await verifyReceipt(rest(), receipt as never, { rollupBatchCount: info.rollupBatchCount });
  return {
    rollupId: receipt.rollupId,
    batchIndex: receipt.batchIndex,
    valid: result.valid,
    mode: result.mode,
    checks: result.checks as Record<string, boolean>,
    reason: result.reason ?? null,
    via,
    receiptHash: receiptHash(receipt),
    checkedAt: Math.floor(Date.now() / 1000),
    durationMs: Date.now() - t0,
  };
}
