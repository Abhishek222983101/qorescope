import type { Level, Petal, PetalInput, RateInput } from "./types";

const ROLLUP = (i: RateInput) => `/qorechain/rdk/v1/rollup/${i.rollupId}`;
const BATCHES = (i: RateInput) => `/qorechain/rdk/v1/batches/${i.rollupId}`;
const MIN_WINDOW_SEC = 3600;

const pt = (label: string, value: string | number | boolean | null, evidence: PetalInput["evidence"], source?: string): PetalInput => ({
  label,
  value: value === null || value === "" ? "none" : String(value),
  evidence,
  source,
});

function petal(id: Petal["id"], level: Level, reason: string, inputs: PetalInput[], notes: string[] = []): Petal {
  return { id, level, reason, inputs, notes };
}

/** State validation: can a wrong state be proven and undone by anyone? */
export function petalSV(i: RateInput): Petal {
  const inputs = [
    pt("Settlement", i.settlement, "CHAIN", ROLLUP(i)),
    pt("Proof system", i.proofSystem, "CHAIN", ROLLUP(i)),
    pt("Execution VM", i.executionVm, "CHAIN", ROLLUP(i)),
    pt("Has verification key", i.hasVerificationKey, "CHAIN", ROLLUP(i)),
    pt("Independent challengers seen", i.incidents.distinctIndependentChallengers, "DERIVED"),
  ];
  if (i.settlement === "zk") {
    return i.hasVerificationKey
      ? petal("sv", "green", "Every batch needs a zero-knowledge proof checked against a registered verification key.", inputs)
      : petal("sv", "red", "This zk rollup has no verification key registered, so its proofs cannot be checked.", inputs);
  }
  if (i.settlement === "optimistic" && i.proofSystem === "fraud" && i.executionVm === "qledger-v1") {
    return i.incidents.distinctIndependentChallengers >= 1
      ? petal("sv", "green", "Anyone can prove a wrong batch and the chain re-executes it; outside watchers have done this here.", inputs)
      : petal("sv", "yellow", "Anyone can prove a wrong batch, but no outside watcher has ever done so here, so the safety net is untested.", inputs);
  }
  return petal("sv", "red", "No fraud or validity proof system the chain can check is in place.", inputs);
}

/** Data availability: can anyone rebuild the state? */
export function petalDA(i: RateInput): Petal {
  const inputs = [pt("DA backend", i.da, "CHAIN", ROLLUP(i)), pt("Privacy", i.privacy || "public", "CHAIN", ROLLUP(i))];
  const notes = ["QoreChain keeps posted data for about 10 days; Qorescope archives it."];
  if (i.da === null) return petal("da", "none", "Data availability is not reported.", inputs, notes);
  if (i.da === "native" && i.privacy === "") return petal("da", "green", "Batch data is posted on QoreChain, so anyone can rebuild the state.", inputs, notes);
  if (i.da === "native") return petal("da", "yellow", "Data is on QoreChain but encrypted, so only members can rebuild the state.", inputs, notes);
  return petal("da", "red", "Data is stored outside QoreChain, so rebuilding the state depends on someone else.", inputs, notes);
}

/** Exit window: can users get out, and has it been proven? */
export function petalExit(i: RateInput): Petal {
  const inputs = [
    pt("Challenge window (s)", i.challengeWindowSec, "CHAIN", ROLLUP(i)),
    pt("Withdrawals paid on chain", i.withdrawalsPaid, "DERIVED"),
    pt("Status", i.status, "CHAIN", ROLLUP(i)),
    pt("Deposit pool (uqor)", i.depositPoolUqor, "CHAIN", ROLLUP(i)),
  ];
  if (i.challengeWindowSec === null) return petal("exit", "none", "The challenge window is not reported.", inputs);
  const pool = BigInt(i.depositPoolUqor || "0");
  if (i.status === "stopped" && pool > 0n) return petal("exit", "red", "The rollup is stopped while deposits remain in it.", inputs);
  const longEnough = i.challengeWindowSec >= MIN_WINDOW_SEC;
  if (longEnough && i.withdrawalsPaid >= 1) return petal("exit", "green", "The challenge window is at least one hour and withdrawals have been paid out on chain.", inputs);
  if (longEnough) return petal("exit", "yellow", "The exit path exists, but no withdrawal has ever been paid out.", inputs);
  if (i.withdrawalsPaid >= 1) return petal("exit", "yellow", "Withdrawals work, but the challenge window is under one hour, leaving little time to catch fraud.", inputs);
  return petal("exit", "red", "The challenge window is under one hour and no withdrawal has ever been paid.", inputs);
}

/** Sequencer failure: can the operator censor? */
export function petalSeq(i: RateInput): Petal {
  const inputs = [pt("Sequencing", i.sequencing, "CHAIN", ROLLUP(i))];
  if (i.sequencing === null) return petal("seq", "none", "Sequencing is not reported.", inputs);
  if (i.sequencing === "based") return petal("seq", "green", "Ordering comes from the QoreChain inbox, so the operator cannot censor transactions.", inputs);
  return petal("seq", "red", "A single sequencer orders transactions and could censor them.", inputs);
}

/** Proposer failure: what if the operator stops posting batches? */
export function petalProp(i: RateInput): Petal {
  const inputs = [
    pt("Status", i.status, "CHAIN", ROLLUP(i)),
    pt("Batches posted", i.batchCount, "CHAIN", BATCHES(i)),
    pt("Hours since last batch", i.lastBatchAgeH === null ? null : i.lastBatchAgeH.toFixed(1), "DERIVED", BATCHES(i)),
    pt("Submitters, last 30 days", i.submitters30d, "DERIVED"),
    pt("Posting restricted to members", i.members.length > 0, "CHAIN", ROLLUP(i)),
  ];
  if (i.batchCount === 0 || i.lastBatchAgeH === null) return petal("prop", "red", "This rollup has never posted a batch.", inputs);
  if (i.status === "paused" || i.status === "stopped") return petal("prop", "red", `The rollup is ${i.status}.`, inputs);
  if (i.lastBatchAgeH > 168) return petal("prop", "red", "No batch has been posted for more than 7 days.", inputs);
  if (i.lastBatchAgeH <= 24 && (i.submitters30d >= 2 || i.members.length === 0))
    return petal("prop", "green", "Batches are posted at least daily, and others can step in if the operator stops.", inputs);
  return petal("prop", "yellow", "Batches are posted, but the last one is over a day old or only one operator can post.", inputs);
}

/** Post-quantum settlement (Qorescope's own petal): is settlement really ML-DSA-87 signed? */
export function petalPQ(i: RateInput): Petal {
  const share = i.windowBatches > 0 ? i.anchoredRecent / i.windowBatches : 0;
  const inputs = [
    pt("Anchored batches (newest 50)", `${i.anchoredRecent} of ${i.windowBatches}`, "DERIVED", BATCHES(i)),
    pt(
      "Newest anchored batch receipt",
      i.receipt === null ? null : i.receipt.valid ? `batch ${i.receipt.batchIndex}: 6 of 6 checks pass` : `batch ${i.receipt.batchIndex}: failed`,
      "VERIFIED",
    ),
    pt("Creator key registered", i.creatorPqc?.registered ?? null, "CHAIN", `/qorechain/pqc/v1/account/<creator>`),
    pt("Creator possession proven", i.creatorPqc?.possessionProven ?? null, "CHAIN", `/qorechain/pqc/v1/account/<creator>`),
  ];
  const notes = i.creatorKem ? ["Disclosure key registered: the operator can receive sealed reports."] : [];
  if (i.anchoredRecent === 0) return petal("pq", "red", "None of the recent batches carries a post-quantum anchor signature.", inputs, notes);
  if (i.receipt === null) return petal("pq", "none", "Batches are anchored, but the settlement receipt has not been checked yet.", inputs, notes);
  if (!i.receipt.valid) return petal("pq", "red", "The newest anchored batch fails the settlement receipt check.", inputs, notes);
  if (share >= 0.9 && i.creatorPqc?.possessionProven) return petal("pq", "green", "Nearly every batch is ML-DSA-87 anchored and the newest receipt passes all six checks.", inputs, notes);
  if (share >= 0.9) return petal("pq", "yellow", "The receipt passes, but the creator's key possession is not proven on chain.", inputs, notes);
  return petal("pq", "yellow", "The newest receipt passes, but only part of the recent batches are anchored.", inputs, notes);
}
