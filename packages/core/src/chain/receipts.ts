import { buildSettlementReceipt, verifySettlementReceipt, type ReceiptVerification, type SettlementReceipt } from "@qorechain/rdk";
import { z } from "zod";
import type { Chain } from "./readers";

export type ReceiptOutcome =
  | { ok: true; receipt: SettlementReceipt; result: ReceiptVerification; via: "latest-anchor" | "full-history" }
  | { ok: false; kind: "no-anchor" | "history-too-large" | "upstream"; message: string };

/** Layers with more batches than this have anchor histories too large to read (the chain's list breaks around 17 MB). */
export const MAX_FULL_HISTORY_BATCHES = 400;

/**
 * Build and verify a settlement receipt (RDK, six checks against live chain state).
 * 1. Cheap path: the latest anchor only. Covers the newest anchored batch of any rollup.
 * 2. Full history, only for layers small enough to read.
 */
export async function checkReceipt(chain: Chain, rollupId: string, batchIndex: number, opts: { rollupBatchCount?: number } = {}): Promise<ReceiptOutcome> {
  try {
    const receipt = await buildSettlementReceipt(chain.rdkLatest, rollupId, batchIndex);
    const result = await verifySettlementReceipt(receipt, { client: chain.rdkLatest });
    return { ok: true, receipt, result, via: "latest-anchor" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!/no anchor commits/.test(msg)) return { ok: false, kind: "upstream", message: msg.slice(0, 300) };
    if ((opts.rollupBatchCount ?? 0) > MAX_FULL_HISTORY_BATCHES) {
      return { ok: false, kind: "history-too-large", message: `Only the newest anchored batch can be checked on a layer this large; batch ${batchIndex} is not covered by the latest anchor.` };
    }
  }
  try {
    const receipt = await buildSettlementReceipt(chain.rdk, rollupId, batchIndex);
    const result = await verifySettlementReceipt(receipt, { client: chain.rdk });
    return { ok: true, receipt, result, via: "full-history" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, kind: /no anchor commits/.test(msg) ? "no-anchor" : "upstream", message: msg.slice(0, 300) };
  }
}

const hex = (max: number) => z.string().max(max).regex(/^[0-9a-fA-F]*$/, "must be hex");

/**
 * A receipt a visitor pastes or tampers with. Strict: unknown fields are rejected, every length is capped, and
 * numbers must be integers. This is the only gate between a request body and the RDK.
 */
export const ReceiptInputSchema = z
  .object({
    version: z.number().int().min(1).max(2),
    chainId: z.string().max(64).optional(),
    rollupId: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
    layerId: z.string().min(1).max(64),
    batchIndex: z.number().int().min(0).max(1_000_000_000),
    creator: z.string().min(10).max(100),
    algorithm: z.string().max(64),
    stateRoot: hex(128),
    layerHeight: z.number().int().min(0),
    validatorSetHash: hex(128),
    mainChainHeight: z.number().int().min(0),
    anchoredAt: z.number().int().min(0),
    pqcSignature: hex(12_000),
    batchStateRoot: hex(128),
    transactionCount: z.number().int().min(0).optional(),
    compressedStateProof: hex(20_000).optional(),
  })
  .strict();

export interface VerifyOutcome {
  result: ReceiptVerification;
  via: "latest-anchor" | "full-history";
}

const NO_CHECKS = { rollupLayerBinding: false, batchStateRoot: false, anchorOnChain: false, creatorAuthority: false, pqcSignature: false, chainBinding: false };

/**
 * Verify a receipt against live chain state (six checks). Cheap path first: the latest anchor only. If that does not
 * validate it and the layer is small enough to read, retry against the full anchor history before saying NOT VALID.
 * Never throws: a failure to verify is reported as `valid: false` with the reason.
 */
export async function verifyReceipt(chain: Chain, receipt: SettlementReceipt, opts: { rollupBatchCount?: number } = {}): Promise<VerifyOutcome> {
  let first: ReceiptVerification;
  try {
    first = await verifySettlementReceipt(receipt, { client: chain.rdkLatest });
  } catch (e) {
    return { result: { valid: false, mode: "chain", checks: NO_CHECKS, reason: (e instanceof Error ? e.message : String(e)).slice(0, 300) }, via: "latest-anchor" };
  }
  if (first.valid || (opts.rollupBatchCount ?? 0) > MAX_FULL_HISTORY_BATCHES) return { result: first, via: "latest-anchor" };
  try {
    return { result: await verifySettlementReceipt(receipt, { client: chain.rdk }), via: "full-history" };
  } catch {
    return { result: first, via: "latest-anchor" };
  }
}
