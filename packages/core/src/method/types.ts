/** Rating engine types. Rules: docs/03-SYSTEM/METHOD.md (method version m1). */
export type Level = "green" | "yellow" | "red" | "none";
export type EvidenceLabel = "VERIFIED" | "CHAIN" | "DERIVED" | "HEURISTIC";
export type PetalId = "sv" | "da" | "exit" | "seq" | "prop" | "pq";
export type Stage = "review" | "0" | "1" | "2";

/** Everything the rules read. Built from Neon by the indexer (packages/db queries); pure data, no I/O here. */
export interface RateInput {
  rollupId: string;
  settlement: string; // optimistic | zk | other
  proofSystem: string | null; // fraud | zk | ...
  executionVm: string | null; // qledger-v1 = the chain can re-execute
  hasVerificationKey: boolean;
  sequencing: string | null; // based | ...
  da: string | null; // native | ...
  privacy: string; // "" | encapsulated
  status: string; // active | paused | stopped
  challengeWindowSec: number | null;
  members: string[];
  depositPoolUqor: string;
  batchCount: number;
  /** Hours since the newest batch; null when there is none. */
  lastBatchAgeH: number | null;
  /** Distinct batch submitters in the last 30 days. */
  submitters30d: number;
  /** Batches among the newest 50 that carried an anchor signature. */
  anchoredRecent: number;
  /** Size of that window (≤ 50). */
  windowBatches: number;
  /** Full RDK receipt check of the newest anchored batch; null when none was checked. */
  receipt: { batchIndex: number; valid: boolean; error: string | null } | null;
  creatorPqc: { registered: boolean; possessionProven: boolean } | null;
  creatorKem: boolean;
  incidents: {
    /** All upheld challenges against this rollup. */
    upheld: number;
    independent: number;
    operator: number;
    drill: number;
    distinctIndependentChallengers: number;
    independentLast30d: number;
    upheldLast7d: number;
    medianCatchSec: number | null;
  };
  withdrawalsPaid: number;
  /** For "now": injected so tests are deterministic. */
  asOf: string;
}

export interface PetalInput {
  label: string;
  value: string;
  evidence: EvidenceLabel;
  /** REST path or other source identifier (the UI turns it into a link). */
  source?: string;
}

export interface Petal {
  id: PetalId;
  level: Level;
  /** One sentence, plain words. */
  reason: string;
  inputs: PetalInput[];
  /** Notes shown but not scored (for example "disclosure key registered"). */
  notes: string[];
}

export interface Rating {
  methodVersion: "m1";
  stage: Stage;
  score: number;
  grade: "A" | "B" | "C" | "D" | "E" | null;
  petals: Record<PetalId, Petal>;
  missingForNext: string[];
  /** "Funds can be lost if…": plain sentences from the red and yellow petals. */
  fundsAtRisk: string[];
  track: {
    batches: number;
    lastBatchAgeH: number | null;
    upheld: number;
    independent: number;
    drill: number;
    operator: number;
    withdrawalsPaid: number;
    medianCatchSec: number | null;
    anchoredRecent: number;
    windowBatches: number;
  };
}
