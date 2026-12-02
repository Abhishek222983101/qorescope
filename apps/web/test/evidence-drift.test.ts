import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EVIDENCE } from "../src/lib/evidence";

/** The /proof page and `pnpm verify` must check the same things: evidence.ts and docs/evidence/checks.json may not drift apart. */
describe("evidence", () => {
  const file = JSON.parse(readFileSync(join(__dirname, "../../../docs/evidence/checks.json"), "utf8")) as { id: string; kind: string; hash?: string; address?: string }[];
  it("every check on the proof page is also in checks.json, and the other way round", () => {
    const page = EVIDENCE.filter((e) => e.check).map((e) => `${e.id}:${e.check!.kind}:${"hash" in e.check! ? e.check!.hash : (e.check as { address: string }).address}`).sort();
    const cli = file.map((c) => `${c.id}:${c.kind}:${c.hash ?? c.address}`).sort();
    expect(page).toEqual(cli);
  });
  it("ids are unique and every entry links somewhere", () => {
    expect(new Set(EVIDENCE.map((e) => e.id)).size).toBe(EVIDENCE.length);
    for (const e of EVIDENCE) expect(e.links.length, e.id).toBeGreaterThan(0);
  });
});
