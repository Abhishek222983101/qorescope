/**
 * Neon schema. Source of truth: docs/03-SYSTEM/DATA-MODEL.md.
 * Amounts are numeric(40,0) uqor. Hex is lowercase without 0x. Every chain-derived table keeps `raw`.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  char,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgView,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });
const uqor = (name: string) => numeric(name, { precision: 40, scale: 0 });
const ts = (name: string) => timestamp(name, { withTimezone: true });
const indexedAt = () => ts("indexed_at").defaultNow().notNull();

/* ───────── chain mirror ───────── */

export const rollups = pgTable("rollups", {
  id: text("id").primaryKey(),
  layerId: text("layer_id").notNull(),
  creator: text("creator").notNull(),
  profile: text("profile"),
  settlementMode: text("settlement_mode").notNull(),
  proofSystem: text("proof_system"),
  executionVm: text("execution_vm"),
  vmType: text("vm_type"),
  sequencing: text("sequencing"),
  daBackend: text("da_backend"),
  privacy: text("privacy").default("").notNull(),
  status: text("status").notNull(),
  hasVerificationKey: boolean("has_verification_key"),
  challengeWindowSec: integer("challenge_window_sec"),
  challengeBond: uqor("challenge_bond"),
  stakeAmount: uqor("stake_amount"),
  escrowBalance: uqor("escrow_balance"),
  depositPool: uqor("deposit_pool"),
  members: jsonb("members").default(sql`'[]'::jsonb`).notNull(),
  createdHeight: bigint("created_height", { mode: "number" }),
  createdAt: ts("created_at"),
  lastBatchIndex: integer("last_batch_index"),
  lastBatchTime: ts("last_batch_time"),
  batchCount: integer("batch_count").default(0).notNull(),
  creatorPqcRegistered: boolean("creator_pqc_registered"),
  creatorPqcProven: boolean("creator_pqc_proven"),
  creatorKem: boolean("creator_kem"),
  creatorCheckedAt: ts("creator_checked_at"),
  raw: jsonb("raw"),
  indexedAt: indexedAt(),
});

export const batches = pgTable(
  "batches",
  {
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index").notNull(),
    stateRoot: text("state_root"),
    prevStateRoot: text("prev_state_root"),
    dataHash: text("data_hash"),
    withdrawalsRoot: text("withdrawals_root"),
    txCount: integer("tx_count"),
    proofType: text("proof_type"),
    status: text("status").notNull(),
    submittedHeight: bigint("submitted_height", { mode: "number" }),
    finalizedHeight: bigint("finalized_height", { mode: "number" }),
    submittedTime: ts("submitted_time"),
    inboxStart: bigint("inbox_start", { mode: "number" }),
    inboxEnd: bigint("inbox_end", { mode: "number" }),
    withdrawalsBound: boolean("withdrawals_bound"),
    withdrawalsRootReduced: boolean("withdrawals_root_reduced"),
    submitter: text("submitter"),
    submitTxHash: text("submit_tx_hash"),
    anchored: boolean("anchored"),
    anchorLayerHeight: bigint("anchor_layer_height", { mode: "number" }),
    raw: jsonb("raw"),
    indexedAt: indexedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.rollupId, t.batchIndex] }),
    index("batches_rollup_time_idx").on(t.rollupId, t.submittedTime.desc()),
  ],
);

export const anchors = pgTable(
  "anchors",
  {
    layerId: text("layer_id").notNull(),
    layerHeight: bigint("layer_height", { mode: "number" }).notNull(),
    rollupId: text("rollup_id"),
    stateRoot: text("state_root"),
    validatorSetHash: text("validator_set_hash"),
    mainChainHeight: bigint("main_chain_height", { mode: "number" }),
    anchoredAt: ts("anchored_at"),
    algorithm: text("algorithm"),
    txCount: integer("tx_count"),
    signatureLen: integer("signature_len"),
    raw: jsonb("raw"),
    indexedAt: indexedAt(),
  },
  (t) => [primaryKey({ columns: [t.layerId, t.layerHeight] })],
);


/** Event log of every successful MsgSubmitBatch (4.6k rows on 2 Dec). Rejected batches are replaced in `batches`, so this is the history. */
export const submissions = pgTable(
  "submissions",
  {
    txHash: text("tx_hash").notNull(),
    msgIndex: integer("msg_index").default(0).notNull(),
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index").notNull(),
    sequencer: text("sequencer").notNull(),
    sender: text("sender").notNull(),
    height: bigint("height", { mode: "number" }).notNull(),
    time: ts("time").notNull(),
    txCount: integer("tx_count"),
    anchorSigned: boolean("anchor_signed").default(false).notNull(),
    indexedAt: indexedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.txHash, t.msgIndex] }),
    index("submissions_rollup_batch_idx").on(t.rollupId, t.batchIndex, t.height.desc()),
    index("submissions_rollup_time_idx").on(t.rollupId, t.time.desc()),
  ],
);

export const incidents = pgTable(
  "incidents",
  {
    txHash: text("tx_hash").notNull(),
    msgIndex: integer("msg_index").default(0).notNull(),
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index"),
    challenger: text("challenger").notNull(),
    height: bigint("height", { mode: "number" }).notNull(),
    time: ts("time").notNull(),
    outcome: text("outcome").default("unknown").notNull(),
    slashedUqor: uqor("slashed_uqor"),
    rewardUqor: uqor("reward_uqor"),
    badBatchTime: ts("bad_batch_time"),
    secondsToCatch: integer("seconds_to_catch"),
    challengerKind: text("challenger_kind").default("independent").notNull(),
    raw: jsonb("raw"),
    indexedAt: indexedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.txHash, t.msgIndex] }),
    index("incidents_rollup_time_idx").on(t.rollupId, t.time.desc()),
    index("incidents_challenger_idx").on(t.challenger),
  ],
);

export const withdrawals = pgTable(
  "withdrawals",
  {
    txHash: text("tx_hash").notNull(),
    msgIndex: integer("msg_index").default(0).notNull(),
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index"),
    recipient: text("recipient"),
    amountUqor: uqor("amount_uqor"),
    height: bigint("height", { mode: "number" }).notNull(),
    time: ts("time").notNull(),
    raw: jsonb("raw"),
    indexedAt: indexedAt(),
  },
  (t) => [primaryKey({ columns: [t.txHash, t.msgIndex] }), index("withdrawals_rollup_idx").on(t.rollupId, t.time.desc())],
);

export const deposits = pgTable(
  "deposits",
  {
    txHash: text("tx_hash").notNull(),
    msgIndex: integer("msg_index").default(0).notNull(),
    rollupId: text("rollup_id").notNull(),
    depositor: text("depositor"),
    amountUqor: uqor("amount_uqor"),
    height: bigint("height", { mode: "number" }).notNull(),
    time: ts("time").notNull(),
    raw: jsonb("raw"),
    indexedAt: indexedAt(),
  },
  (t) => [primaryKey({ columns: [t.txHash, t.msgIndex] }), index("deposits_rollup_idx").on(t.rollupId, t.time.desc())],
);

export const watchers = pgTable("watchers", {
  address: text("address").primaryKey(),
  label: text("label"),
  attributionUrl: text("attribution_url"),
  challengesWon: integer("challenges_won").default(0).notNull(),
  rollupsCovered: integer("rollups_covered").default(0).notNull(),
  fastestCatchSec: integer("fastest_catch_sec"),
  medianCatchSec: integer("median_catch_sec"),
  firstSeen: ts("first_seen"),
  lastSeen: ts("last_seen"),
});

export const postedData = pgTable(
  "posted_data",
  {
    rollupId: text("rollup_id").notNull(),
    height: bigint("height", { mode: "number" }).notNull(),
    idx: integer("idx").default(0).notNull(),
    poster: text("poster"),
    payload: bytea("payload"),
    dataHash: text("data_hash"),
    size: integer("size"),
    source: text("source").default("posted_data").notNull(),
    indexedAt: indexedAt(),
  },
  (t) => [primaryKey({ columns: [t.rollupId, t.height, t.idx] })],
);

/* ───────── our computed data ───────── */

export const ratings = pgTable(
  "ratings",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    rollupId: text("rollup_id").notNull(),
    computedAt: ts("computed_at").defaultNow().notNull(),
    methodVersion: text("method_version").notNull(),
    stage: text("stage").notNull(),
    score: smallint("score").notNull(),
    grade: char("grade", { length: 1 }),
    petals: jsonb("petals").notNull(),
    track: jsonb("track").notNull(),
    missingForNext: jsonb("missing_for_next").notNull(),
    inputsHash: text("inputs_hash").notNull(),
  },
  (t) => [index("ratings_rollup_time_idx").on(t.rollupId, t.computedAt.desc())],
);

/** Latest rating per rollup. Created in the migration (see src/views.sql). */
export const currentRatings = pgView("current_ratings", {
  id: bigint("id", { mode: "number" }),
  rollupId: text("rollup_id"),
  computedAt: ts("computed_at"),
  methodVersion: text("method_version"),
  stage: text("stage"),
  score: smallint("score"),
  grade: char("grade", { length: 1 }),
  petals: jsonb("petals"),
  track: jsonb("track"),
  missingForNext: jsonb("missing_for_next"),
  inputsHash: text("inputs_hash"),
}).existing();

export const receipts = pgTable(
  "receipts",
  {
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index").notNull(),
    receipt: jsonb("receipt"),
    receiptHash: text("receipt_hash"),
    valid: boolean("valid").notNull(),
    mode: text("mode"),
    checks: jsonb("checks"),
    error: text("error"),
    rdkVersion: text("rdk_version"),
    checkedAt: ts("checked_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.rollupId, t.batchIndex] })],
);

export const verdicts = pgTable(
  "verdicts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index").notNull(),
    verdict: text("verdict").notNull(),
    receiptHash: text("receipt_hash").notNull(),
    signerQor: text("signer_qor").notNull(),
    signerEvm: text("signer_evm").notNull(),
    nonce: bigint("nonce", { mode: "number" }).notNull(),
    issuedAt: bigint("issued_at", { mode: "number" }).notNull(),
    expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
    text: text("text").notNull(),
    signature: text("signature"),
    pubkey: text("pubkey"),
    sigVerifiedAt: ts("sig_verified_at"),
    feeTxHash: text("fee_tx_hash"),
    feeConfirmedAt: ts("fee_confirmed_at"),
    evmTxHash: text("evm_tx_hash"),
    onchainId: text("onchain_id"),
    blockNumber: bigint("block_number", { mode: "number" }),
    status: text("status").default("draft").notNull(),
    refusal: text("refusal"),
    source: text("source").default("user").notNull(),
    createdAt: ts("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("verdicts_fee_tx_uq").on(t.feeTxHash),
    uniqueIndex("verdicts_evm_tx_uq").on(t.evmTxHash),
    index("verdicts_status_idx").on(t.status, t.createdAt.desc()),
    index("verdicts_batch_idx").on(t.rollupId, t.batchIndex),
  ],
);

/* ───────── users and sessions ───────── */

export const users = pgTable("users", {
  address: text("address").primaryKey(),
  evm: text("evm"),
  firstSeen: ts("first_seen").defaultNow().notNull(),
  lastSeen: ts("last_seen").defaultNow().notNull(),
  pqcRegistered: boolean("pqc_registered"),
});

export const authNonces = pgTable("auth_nonces", {
  nonce: text("nonce").primaryKey(),
  address: text("address"),
  issuedAt: ts("issued_at").defaultNow().notNull(),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
});

export const watchlist = pgTable(
  "watchlist",
  {
    address: text("address").notNull(),
    rollupId: text("rollup_id").notNull(),
    createdAt: ts("created_at").defaultNow().notNull(),
    lastSeenRatingId: bigint("last_seen_rating_id", { mode: "number" }),
  },
  (t) => [primaryKey({ columns: [t.address, t.rollupId] })],
);

export const disclosures = pgTable("disclosures", {
  id: uuid("id").defaultRandom().primaryKey(),
  rollupId: text("rollup_id").notNull(),
  recipient: text("recipient").notNull(),
  envelopeText: text("envelope_text").notNull(),
  sender: text("sender"),
  createdAt: ts("created_at").defaultNow().notNull(),
});

/* ───────── operations ───────── */

export const indexerRuns = pgTable("indexer_runs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  startedAt: ts("started_at").defaultNow().notNull(),
  finishedAt: ts("finished_at"),
  status: text("status").default("running").notNull(),
  stats: jsonb("stats"),
  error: text("error"),
});

export const cursors = pgTable("cursors", {
  key: text("key").primaryKey(),
  height: bigint("height", { mode: "number" }).notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});

/**
 * Independent re-execution of qledger-v1 batches: the batch's posted inputs, replayed from an empty ledger with the RDK's
 * own execution rules, compared with the roots the chain recorded. One row per batch.
 *   match: both roots equal what the chain recorded
 *   diff: a root differs (the chain's fraud-proof rule would say the batch is wrong)
 *   unavailable: could not be replayed (reason says why, for example the chain pruned the data)
 */
export const replays = pgTable(
  "replays",
  {
    rollupId: text("rollup_id").notNull(),
    batchIndex: integer("batch_index").notNull(),
    status: text("status").notNull(),
    entries: integer("entries"),
    computedStateRoot: text("computed_state_root"),
    computedWithdrawalsRoot: text("computed_withdrawals_root"),
    reason: text("reason"),
    checkedAt: ts("checked_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.rollupId, t.batchIndex] })],
);

/* ───────── Telegram alerts ───────── */

/** A QoreX address linked to one Telegram chat, through a single-use code the signed-in person opens in Telegram. */
export const telegramLinks = pgTable(
  "telegram_links",
  {
    chatId: bigint("chat_id", { mode: "number" }).primaryKey(),
    address: text("address").notNull(),
    linkedAt: ts("linked_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("telegram_links_address_uq").on(t.address)],
);

export const telegramCodes = pgTable("telegram_codes", {
  code: text("code").primaryKey(),
  address: text("address").notNull(),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
});

/** One row per alert actually sent, so an event is never sent twice to the same chat. */
export const alertLog = pgTable(
  "alert_log",
  {
    chatId: bigint("chat_id", { mode: "number" }).notNull(),
    eventKey: text("event_key").notNull(),
    sentAt: ts("sent_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.chatId, t.eventKey] })],
);
