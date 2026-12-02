import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rate, type PetalId, type RateInput } from "../src";

/** Real chain data frozen on 2 Dec 2026 (rate-inputs.json). These pin METHOD m1 against actual rollups. */
const inputs = JSON.parse(readFileSync(new URL("../fixtures/rate-inputs.json", import.meta.url), "utf8")) as RateInput[];
const by = (id: string) => rate(inputs.find((i) => i.rollupId === id)!);
const levels = (id: string) => Object.fromEntries(Object.entries(by(id).petals).map(([k, p]) => [k, p.level]));

describe("METHOD §7 fixtures (live data)", () => {
  it("has all rollups", () => expect(inputs.length).toBeGreaterThanOrEqual(26));

  it("bergwacht-1: partly anchored → pq yellow, exits proven, Stage 1", () => {
    const r = by("bergwacht-1");
    expect(r.petals.pq.level).toBe("yellow");
    expect(r.petals.exit.level).toBe("green");
    expect(r.stage).toBe("1");
    expect(r.track.anchoredRecent).toBeLessThan(r.track.windowBatches);
  });

  it("setoff-1: outside watchers proved fraud 14 times → sv green", () => {
    const r = by("setoff-1");
    expect(r.petals.sv.level).toBe("green");
    expect(r.track.independent).toBe(14);
  });

  it("quill-ledger-1: never anchored → pq red, Stage 0", () => {
    const r = by("quill-ledger-1");
    expect(r.petals.pq.level).toBe("red");
    expect(r.stage).toBe("0");
    expect(r.fundsAtRisk.join(" ")).toMatch(/anchor/);
  });

  it("augury-oracle: never posted a batch → under review, no grade", () => {
    const r = by("augury-oracle");
    expect(r.stage).toBe("review");
    expect(r.grade).toBeNull();
    expect(r.petals.prop.level).toBe("red");
  });

  it("wicketgate-pay: green across the board", () => {
    expect(Object.values(levels("wicketgate-pay")).every((l) => l === "green")).toBe(true);
    expect(["1", "2"]).toContain(by("wicketgate-pay").stage);
  });

  it("a stopped zk rollup: proposer red, grade capped at D", () => {
    const r = by("cloister-dev-3");
    expect(r.petals.prop.level).toBe("red");
    expect(["D", "E"]).toContain(r.grade);
  });
});

describe("invariants over every rollup", () => {
  it.each(inputs.map((i) => [i.rollupId]))("%s: score equals petal points; grade matches band", (id) => {
    const r = by(id as string);
    const pts = (Object.values(r.petals) as { level: string }[]).reduce((n, p) => n + (p.level === "green" ? 2 : p.level === "yellow" ? 1 : 0), 0);
    expect(r.score).toBe(pts);
    if (r.stage === "review") expect(r.grade).toBeNull();
    else expect(r.grade).toMatch(/^[A-E]$/);
    for (const id2 of Object.keys(r.petals) as PetalId[]) {
      expect(r.petals[id2].reason.length).toBeGreaterThan(10);
      expect(r.petals[id2].inputs.length).toBeGreaterThan(0);
    }
  });
  it("stages spread across at least 3 values", () => {
    expect(new Set(inputs.map((i) => rate(i).stage)).size).toBeGreaterThanOrEqual(3);
  });
});
