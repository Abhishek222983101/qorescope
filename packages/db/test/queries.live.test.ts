import { afterAll, describe, expect, it } from "vitest";
import { batchesPage, boardRows, health, incidentsFeed, livenessSeries, pool, ratingHistory, rollupDetail, watcherBoard } from "../src";

/** Runs against the real Neon data when DATABASE_URL is set (locally); skipped in CI, which has no database. */
const live = Boolean(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const p = live ? pool() : null;
afterAll(async () => { await p?.end(); });

describe.skipIf(!live)("read queries on live data", () => {
  const db = () => p!.db as never;

  it("boardRows: every rollup, best stage first", async () => {
    const rows = await boardRows(db());
    expect(rows.length).toBeGreaterThanOrEqual(26);
    const order = (s: string) => ({ "2": 3, "1": 2, "0": 1, review: 0 })[s] ?? 0;
    for (let i = 1; i < rows.length; i++) expect(order(rows[i - 1]!.stage)).toBeGreaterThanOrEqual(order(rows[i]!.stage));
    const q = rows.find((r) => r.id === "quill-ledger-1")!;
    expect(q.levels.pq).toBe("red");
    expect(rows.find((r) => r.id === "augury-oracle")!.stage).toBe("review");
  });

  it("rollupDetail: bergwacht-1 has petals with sources and a valid receipt", async () => {
    const d = await rollupDetail(db(), "bergwacht-1");
    expect(d).not.toBeNull();
    expect(Object.keys(d!.petals).sort()).toEqual(["da", "exit", "pq", "prop", "seq", "sv"]);
    expect(d!.petals.pq!.inputs.length).toBeGreaterThan(0);
    expect(d!.receipt?.valid).toBe(true);
    expect(Object.values(d!.receipt!.checks!)).toEqual([true, true, true, true, true, true]);
  });

  it("rollupDetail: unknown id is null, not an error", async () => {
    expect(await rollupDetail(db(), "does-not-exist")).toBeNull();
  });

  it("batchesPage: keyset pagination walks newest to oldest without gaps or repeats", async () => {
    const a = await batchesPage(db(), "setoff-1", null, 50);
    expect(a.items).toHaveLength(50);
    expect(a.nextCursor).toBe(a.items[49]!.batchIndex);
    const b = await batchesPage(db(), "setoff-1", a.nextCursor, 50);
    expect(b.items[0]!.batchIndex).toBeLessThan(a.items[49]!.batchIndex);
    const ids = [...a.items, ...b.items].map((x) => x.batchIndex);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("incidentsFeed: setoff-1 has its 14 independent catches", async () => {
    const inc = await incidentsFeed(db(), { rollupId: "setoff-1", limit: 100 });
    expect(inc).toHaveLength(14);
    expect(inc.every((i) => i.kind === "independent")).toBe(true);
    expect((await incidentsFeed(db(), { limit: 200 })).length).toBeGreaterThanOrEqual(50);
  });

  it("watcherBoard, ratingHistory, livenessSeries, health", async () => {
    expect((await watcherBoard(db())).length).toBeGreaterThanOrEqual(6);
    expect((await ratingHistory(db(), "bergwacht-1")).length).toBeGreaterThanOrEqual(1);
    const s = await livenessSeries(db(), "sealed-scouts-1", 30);
    expect(s).toHaveLength(30);
    expect(s.some((x) => x.n > 0)).toBe(true);
    const h = await health(db());
    expect(h.lastIndexedAt).not.toBeNull();
    expect(h.rollups).toBeGreaterThanOrEqual(26);
  });
});
