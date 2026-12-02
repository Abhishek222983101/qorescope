import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import * as s from "../src/schema";

describe("schema (DATA-MODEL.md)", () => {
  const tables = [s.rollups, s.batches, s.anchors, s.submissions, s.incidents, s.withdrawals, s.deposits, s.watchers, s.postedData, s.ratings, s.receipts, s.verdicts, s.users, s.authNonces, s.watchlist, s.disclosures, s.indexerRuns, s.cursors];
  it("defines the 18 tables (17 from DATA-MODEL plus the submissions log)", () => {
    expect(tables).toHaveLength(18);
    expect(new Set(tables.map(getTableName)).size).toBe(18);
  });
  it("names match CANON §9", () => {
    expect(tables.map(getTableName)).toEqual(expect.arrayContaining(["rollups", "batches", "anchors", "incidents", "withdrawals", "deposits", "watchers", "posted_data", "ratings", "receipts", "verdicts", "users", "auth_nonces", "watchlist", "disclosures", "indexer_runs", "cursors"]));
  });
});
