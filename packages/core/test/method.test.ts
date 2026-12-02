import { describe, expect, it } from "vitest";
import { grade, petalDA, petalExit, petalProp, petalPQ, petalSeq, petalSV, rate, type RateInput } from "../src";

/** A rollup that earns green everywhere and Stage 2. Each test changes only what it checks. */
const perfect: RateInput = {
  rollupId: "perfect-1",
  settlement: "optimistic",
  proofSystem: "fraud",
  executionVm: "qledger-v1",
  hasVerificationKey: false,
  sequencing: "based",
  da: "native",
  privacy: "",
  status: "active",
  challengeWindowSec: 3600,
  members: [],
  depositPoolUqor: "5000000",
  batchCount: 40,
  lastBatchAgeH: 1,
  submitters30d: 2,
  anchoredRecent: 40,
  windowBatches: 40,
  receipt: { batchIndex: 39, valid: true, error: null },
  creatorPqc: { registered: true, possessionProven: true },
  creatorKem: true,
  incidents: { upheld: 3, independent: 3, operator: 0, drill: 0, distinctIndependentChallengers: 2, independentLast30d: 3, upheldLast7d: 0, medianCatchSec: 8 },
  withdrawalsPaid: 4,
  asOf: "2026-12-02T12:00:00Z",
};
const w = (patch: Partial<RateInput>): RateInput => ({ ...perfect, ...patch });
const inc = (patch: Partial<RateInput["incidents"]>) => w({ incidents: { ...perfect.incidents, ...patch } });

describe("state validation (sv)", () => {
  it("green: fraud proofs, re-executable, outside watcher seen", () => expect(petalSV(perfect).level).toBe("green"));
  it("yellow: same setup but no outside watcher ever", () => expect(petalSV(inc({ distinctIndependentChallengers: 0, independent: 0 })).level).toBe("yellow"));
  it("green: zk with a verification key", () => expect(petalSV(w({ settlement: "zk", proofSystem: "zk", hasVerificationKey: true })).level).toBe("green"));
  it("red: zk without a key", () => expect(petalSV(w({ settlement: "zk", hasVerificationKey: false })).level).toBe("red"));
  it("red: a VM the chain cannot re-execute", () => expect(petalSV(w({ executionVm: "cosmwasm" })).level).toBe("red"));
  it("red: no proof system", () => expect(petalSV(w({ proofSystem: null })).level).toBe("red"));
});

describe("data availability (da)", () => {
  it("green", () => expect(petalDA(perfect).level).toBe("green"));
  it("yellow when encrypted", () => expect(petalDA(w({ privacy: "encapsulated" })).level).toBe("yellow"));
  it("red off-chain", () => expect(petalDA(w({ da: "celestia" })).level).toBe("red"));
  it("none when unreported", () => expect(petalDA(w({ da: null })).level).toBe("none"));
});

describe("exit window (exit)", () => {
  it("green", () => expect(petalExit(perfect).level).toBe("green"));
  it("yellow: no withdrawal yet", () => expect(petalExit(w({ withdrawalsPaid: 0 })).level).toBe("yellow"));
  it("yellow: short window but paid", () => expect(petalExit(w({ challengeWindowSec: 600 })).level).toBe("yellow"));
  it("red: short window and never paid", () => expect(petalExit(w({ challengeWindowSec: 600, withdrawalsPaid: 0 })).level).toBe("red"));
  it("red: stopped with money inside", () => expect(petalExit(w({ status: "stopped" })).level).toBe("red"));
  it("not red: stopped but empty", () => expect(petalExit(w({ status: "stopped", depositPoolUqor: "0" })).level).toBe("green"));
});

describe("sequencer failure (seq)", () => {
  it("green when based", () => expect(petalSeq(perfect).level).toBe("green"));
  it("red otherwise", () => expect(petalSeq(w({ sequencing: "centralized" })).level).toBe("red"));
});

describe("proposer failure (prop)", () => {
  it("green: fresh, open posting", () => expect(petalProp(perfect).level).toBe("green"));
  it("green: fresh, two submitters even if restricted", () => expect(petalProp(w({ members: ["qor1a"], submitters30d: 2 })).level).toBe("green"));
  it("yellow: fresh but one submitter and restricted", () => expect(petalProp(w({ members: ["qor1a"], submitters30d: 1 })).level).toBe("yellow"));
  it("yellow: 3 days old", () => expect(petalProp(w({ lastBatchAgeH: 72 })).level).toBe("yellow"));
  it("red: over 7 days", () => expect(petalProp(w({ lastBatchAgeH: 169 })).level).toBe("red"));
  it("red: paused", () => expect(petalProp(w({ status: "paused" })).level).toBe("red"));
  it("red: never posted", () => expect(petalProp(w({ batchCount: 0, lastBatchAgeH: null })).level).toBe("red"));
});

describe("post-quantum settlement (pq)", () => {
  it("green", () => expect(petalPQ(perfect).level).toBe("green"));
  it("red: nothing anchored", () => expect(petalPQ(w({ anchoredRecent: 0, receipt: null })).level).toBe("red"));
  it("red: newest receipt fails", () => expect(petalPQ(w({ receipt: { batchIndex: 39, valid: false, error: null } })).level).toBe("red"));
  it("yellow: partly anchored", () => expect(petalPQ(w({ anchoredRecent: 20 })).level).toBe("yellow"));
  it("yellow: creator possession unproven", () => expect(petalPQ(w({ creatorPqc: { registered: true, possessionProven: false } })).level).toBe("yellow"));
  it("none: anchored but receipt not checked yet", () => expect(petalPQ(w({ receipt: null })).level).toBe("none"));
  it("notes the disclosure key without scoring it", () => {
    expect(petalPQ(perfect).notes.join(" ")).toMatch(/Disclosure key/);
    expect(petalPQ(w({ creatorKem: false })).notes).toEqual([]);
  });
});

describe("stage", () => {
  it("Stage 2: everything green, paid, no recent fraud", () => {
    const r = rate(perfect);
    expect(r.stage).toBe("2");
    expect(r.score).toBe(12);
    expect(r.grade).toBe("A");
    expect(r.missingForNext).toEqual([]);
  });
  it("Stage 1 when fraud was upheld in the last 7 days", () => {
    const r = rate(inc({ upheldLast7d: 1 }));
    expect(r.stage).toBe("1");
    expect(r.missingForNext.join(" ")).toMatch(/7 days/);
  });
  it("Stage 1 with a yellow petal, and says what to fix", () => {
    const r = rate(w({ withdrawalsPaid: 0 }));
    expect(r.stage).toBe("1");
    expect(r.missingForNext.join(" ")).toMatch(/exit window to green/);
  });
  it("Stage 0 without outside-watcher activity in 30 days", () => {
    const r = rate(inc({ independentLast30d: 0 }));
    expect(r.stage).toBe("0");
    expect(r.missingForNext.join(" ")).toMatch(/last 30 days/);
  });
  it("Stage 0 when nothing is anchored (the quill-ledger-1 case)", () => {
    const r = rate(w({ anchoredRecent: 0, receipt: null }));
    expect(r.stage).toBe("0");
    expect(r.petals.pq.level).toBe("red");
  });
  it("Under review when no batch was ever posted (the augury-oracle case)", () => {
    const r = rate(w({ batchCount: 0, lastBatchAgeH: null, anchoredRecent: 0, windowBatches: 0, receipt: null, withdrawalsPaid: 0 }));
    expect(r.stage).toBe("review");
    expect(r.grade).toBeNull();
    expect(r.missingForNext[0]).toMatch(/at least one batch/);
  });
  it("Stage 0 with the missing proof system listed as a gap", () => {
    const r = rate(w({ proofSystem: null }));
    expect(r.stage).toBe("0");
    expect(r.missingForNext.join(" ")).toMatch(/proof system/);
  });
});

describe("score and grade", () => {
  it.each([[12, "A"], [11, "A"], [10, "B"], [9, "B"], [8, "C"], [7, "C"], [6, "D"], [4, "D"], [3, "E"], [0, "E"]])("score %i → %s", (s, g) => {
    expect(grade(s as number, "1", "active")).toBe(g);
  });
  it("stopped rollups are capped at D", () => expect(grade(12, "1", "stopped")).toBe("D"));
  it("no grade under review", () => expect(grade(12, "review", "active")).toBeNull());
});

describe("funds at risk", () => {
  it("lists red before yellow, nothing for a perfect rollup", () => {
    expect(rate(perfect).fundsAtRisk).toEqual([]);
    const r = rate(w({ anchoredRecent: 0, receipt: null, withdrawalsPaid: 0 }));
    expect(r.fundsAtRisk[0]).toMatch(/anchor/);
    expect(r.fundsAtRisk.length).toBe(2);
  });
});

describe("determinism", () => {
  it("same input, same rating", () => expect(rate(perfect)).toEqual(rate(structuredClone(perfect))));
});
