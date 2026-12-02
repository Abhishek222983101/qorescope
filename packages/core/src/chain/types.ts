import { z } from "zod";

/** Chain REST returns int64/uint64 as strings. These helpers keep that boundary in one place. */
const int = z.union([z.string(), z.number()]).transform((v) => Number(v));
const intOpt = z.union([z.string(), z.number(), z.null()]).optional().transform((v) => (v === undefined || v === null || v === "" ? null : Number(v)));
const amt = z.union([z.string(), z.number()]).optional().transform((v) => (v === undefined || v === "" ? "0" : String(v)));
const str = z.string().nullable().optional().transform((v) => v ?? null);

/** `/qorechain/rdk/v1/rollup/{id}` (fields observed 2 Dec 2026). */
export const RollupSchema = z
  .object({
    rollup_id: z.string(),
    creator: z.string(),
    profile: str,
    settlement_mode: z.string(),
    da_backend: str,
    vm_type: str,
    status: z.string(),
    stake_amount: amt,
    layer_id: z.string(),
    created_height: intOpt,
    escrow_balance: amt,
    challenge_window_sec: intOpt,
    challenge_bond: amt,
    proof_system: str,
    has_verification_key: z.boolean().optional().default(false),
    sequencing: str,
    execution_vm: str,
    privacy: z.string().nullable().optional().transform((v) => v ?? ""),
    members: z.array(z.string()).optional().default([]),
    deposit_pool: amt,
  })
  .transform((r) => ({
    id: r.rollup_id,
    layerId: r.layer_id,
    creator: r.creator,
    profile: r.profile,
    settlementMode: r.settlement_mode,
    proofSystem: r.proof_system,
    executionVm: r.execution_vm,
    vmType: r.vm_type,
    sequencing: r.sequencing,
    daBackend: r.da_backend,
    privacy: r.privacy,
    status: r.status,
    hasVerificationKey: r.has_verification_key,
    challengeWindowSec: r.challenge_window_sec,
    challengeBond: r.challenge_bond,
    stakeAmount: r.stake_amount,
    escrowBalance: r.escrow_balance,
    depositPool: r.deposit_pool,
    members: r.members,
    createdHeight: r.created_height,
  }));
export type Rollup = z.infer<typeof RollupSchema>;

/** `/qorechain/rdk/v1/batches/{id}` item (fields observed 2 Dec 2026). */
export const BatchSchema = z
  .object({
    rollup_id: z.string(),
    batch_index: int,
    state_root: str,
    prev_state_root: str,
    tx_count: intOpt,
    data_hash: str,
    proof_type: str,
    status: z.string(),
    submitted_at: intOpt,
    finalized_at: intOpt,
    withdrawals_root: str,
    submitted_time: intOpt,
    withdrawals_bound: z.boolean().optional(),
    inbox_start: intOpt,
    inbox_end: intOpt,
    withdrawals_root_reduced: z.boolean().optional(),
  })
  .transform((b) => ({
    rollupId: b.rollup_id,
    batchIndex: b.batch_index,
    stateRoot: b.state_root,
    prevStateRoot: b.prev_state_root,
    dataHash: b.data_hash,
    withdrawalsRoot: b.withdrawals_root,
    txCount: b.tx_count,
    proofType: b.proof_type,
    status: b.status,
    submittedHeight: b.submitted_at,
    finalizedHeight: b.finalized_at,
    submittedTime: b.submitted_time === null ? null : new Date(b.submitted_time * 1000),
    inboxStart: b.inbox_start,
    inboxEnd: b.inbox_end,
    withdrawalsBound: b.withdrawals_bound ?? null,
    withdrawalsRootReduced: b.withdrawals_root_reduced ?? null,
  }));
export type Batch = z.infer<typeof BatchSchema>;

/** `/qorechain/multilayer/v1/anchor/{layer}` */
export const AnchorSchema = z
  .object({
    layer_id: z.string(),
    layer_height: int,
    state_root: str,
    validator_set_hash: str,
    main_chain_height: intOpt,
    anchored_at: intOpt,
    pqc_aggregate_signature: str,
    transaction_count: intOpt,
  })
  .transform((a) => ({
    layerId: a.layer_id,
    layerHeight: a.layer_height,
    stateRoot: a.state_root,
    validatorSetHash: a.validator_set_hash,
    mainChainHeight: a.main_chain_height,
    anchoredAt: a.anchored_at === null ? null : new Date(a.anchored_at * 1000),
    signatureLen: a.pqc_aggregate_signature ? Buffer.from(a.pqc_aggregate_signature, "base64").length : null,
    txCount: a.transaction_count,
  }));
export type Anchor = z.infer<typeof AnchorSchema>;
