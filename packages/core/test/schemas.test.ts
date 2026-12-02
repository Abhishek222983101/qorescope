import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AnchorSchema, BatchSchema, RollupSchema } from "../src";

const dir = new URL("../fixtures/", import.meta.url);
const read = (f: string) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as Record<string, unknown>;
const files = (prefix: string) => readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".json"));

describe("zod schemas parse real chain responses", () => {
  it("every rollup in the registry listing", () => {
    const list = read("rollups.json").rollups as unknown[];
    expect(list.length).toBeGreaterThanOrEqual(26);
    for (const r of list) {
      const p = RollupSchema.parse(r);
      expect(p.id).toBeTruthy();
      expect(["optimistic", "zk"]).toContain(p.settlementMode);
      expect(p.depositPool).toMatch(/^\d+$/);
    }
  });

  it.each(files("rollup-"))("single rollup %s", (f) => {
    const body = read(f);
    expect(RollupSchema.parse(body.rollup ?? body).id).toBeTruthy();
  });

  it.each(files("batches-"))("every batch in %s", (f) => {
    const batches = (read(f).batches as unknown[]) ?? [];
    for (const b of batches) {
      const p = BatchSchema.parse(b);
      expect(Number.isInteger(p.batchIndex)).toBe(true);
      expect(["pending", "finalized", "rejected"]).toContain(p.status);
      expect(p.submittedTime === null || p.submittedTime instanceof Date).toBe(true);
    }
  });

  it.each(files("anchor-"))("anchor in %s", (f) => {
    const body = read(f);
    const a = AnchorSchema.parse(body.anchor ?? body);
    expect(a.layerHeight).toBeGreaterThanOrEqual(0);
    expect(a.signatureLen).toBeGreaterThan(4000); // ML-DSA-87 signatures are 4,627 bytes
  });

  it("rejects a rollup missing required fields", () => {
    expect(() => RollupSchema.parse({ rollup_id: "x" })).toThrow();
  });
});
