import { buildSettlementReceipt, verifySettlementReceipt, type ReceiptVerification, type SettlementReceipt } from "@qorechain/rdk";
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
