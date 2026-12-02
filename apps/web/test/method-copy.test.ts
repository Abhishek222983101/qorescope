import { describe, expect, it } from "vitest";
import { rate, type RateInput } from "@qorescope/core";
import { GRADES, PETAL_COPY, STAGES } from "../src/lib/method-copy";

const input: RateInput = {
  rollupId: "x", settlement: "optimistic", proofSystem: "fraud", executionVm: "qledger-v1", hasVerificationKey: false, sequencing: "based", da: "native", privacy: "",
  status: "active", challengeWindowSec: 3600, members: [], depositPoolUqor: "1", batchCount: 3, lastBatchAgeH: 1, submitters30d: 1, anchoredRecent: 3, windowBatches: 3,
  receipt: { batchIndex: 2, valid: true, error: null }, creatorPqc: { registered: true, possessionProven: true }, creatorKem: false,
  incidents: { upheld: 1, independent: 1, operator: 0, drill: 0, distinctIndependentChallengers: 1, independentLast30d: 1, upheldLast7d: 0, medianCatchSec: 5 }, withdrawalsPaid: 1, asOf: "2026-12-02T00:00:00Z",
};

/** The /method page and the engine are two copies of the same rules. This keeps their shape from drifting. */
describe("public method wording matches the engine", () => {
  it("covers exactly the engine's six petals, in the engine's order", () => {
    expect(PETAL_COPY.map((p) => p.id)).toEqual(Object.keys(rate(input).petals));
  });
  it("every petal has all three colour rules and a question", () => {
    for (const p of PETAL_COPY) for (const k of ["question", "green", "yellow", "red", "evidence"] as const) expect(p[k].length, `${p.id}.${k}`).toBeGreaterThan(20);
  });
  it("has the four stages and five grade bands the engine can produce", () => {
    expect(STAGES.map((s) => s.name)).toEqual(["Under review", "Stage 0", "Stage 1", "Stage 2"]);
    expect(GRADES.map((g) => g.g)).toEqual(["A", "B", "C", "D", "E"]);
    expect(rate(input).grade).toMatch(/^[A-E]$/);
  });
});
