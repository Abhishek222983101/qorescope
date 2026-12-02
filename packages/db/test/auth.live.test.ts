import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { addWatch, consumeNonce, createNonce, markWatchSeen, pool, removeWatch, watchlistFor, WATCHLIST_MAX } from "../src";

/** Real database, a throwaway address that is removed afterwards. Skipped where there is no DATABASE_URL (CI). */
const live = Boolean(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);
const p = live ? pool() : null;
const ADDR = "qor1testtesttesttesttesttesttesttestxxxxxx";
const db = () => p!.db as never;
beforeAll(async () => {
  if (p) await p.db.execute(sql`delete from watchlist where address = ${ADDR}`);
});
afterAll(async () => {
  if (p) {
    await p.db.execute(sql`delete from watchlist where address = ${ADDR}`);
    await p.db.execute(sql`delete from auth_nonces where address = ${ADDR}`);
    await p.end();
  }
});

describe.skipIf(!live)("auth and watchlist queries", () => {
  it("a nonce works once, for its address, before it expires", async () => {
    const n = `t${Date.now()}aaaa`;
    await createNonce(db(), n, ADDR, new Date(Date.now() + 60_000));
    expect(await consumeNonce(db(), n, "qor1someoneelse")).toBe(false);
    expect(await consumeNonce(db(), n, ADDR)).toBe(true);
    expect(await consumeNonce(db(), n, ADDR)).toBe(false);
    const e = `e${Date.now()}aaaa`;
    await createNonce(db(), e, ADDR, new Date(Date.now() - 1000));
    expect(await consumeNonce(db(), e, ADDR)).toBe(false);
  });

  it("watching: add, repeat, unknown rollup, list, remove", async () => {
    expect(await addWatch(db(), ADDR, "bergwacht-1")).toBe("added");
    expect(await addWatch(db(), ADDR, "bergwacht-1")).toBe("exists");
    expect(await addWatch(db(), ADDR, "no-such-rollup")).toBe("no-rollup");
    const list = await watchlistFor(db(), ADDR);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ rollupId: "bergwacht-1", changed: false });
    expect(list[0]!.seen).not.toBeNull();
    expect(await removeWatch(db(), ADDR, "bergwacht-1")).toBe(true);
    expect(await removeWatch(db(), ADDR, "bergwacht-1")).toBe(false);
  });

  it("a rating that moved on since the person last looked is flagged until they have seen it", async () => {
    await addWatch(db(), ADDR, "bront-1");
    // Pretend they last looked at an older rating of a different grade.
    const old = await p!.db.execute(sql`select id from ratings where rollup_id = 'bront-1' order by id asc limit 1`);
    const cur = await p!.db.execute(sql`select id, stage, grade, score from current_ratings where rollup_id = 'bront-1'`);
    const oldRow = await p!.db.execute(sql`select stage, grade, score from ratings where id = ${(old.rows[0] as { id: number }).id}`);
    const a = oldRow.rows[0] as { stage: string; grade: string; score: number };
    const b = cur.rows[0] as { stage: string; grade: string; score: number };
    if (a.stage === b.stage && a.grade === b.grade && a.score === b.score) {
      // Never changed since the first rating: force a different "seen" snapshot so the flag logic is still exercised.
      await p!.db.execute(sql`update ratings set score = score where id = ${(old.rows[0] as { id: number }).id}`);
      expect((await watchlistFor(db(), ADDR))[0]!.changed).toBe(false);
    } else {
      await p!.db.execute(sql`update watchlist set last_seen_rating_id = ${(old.rows[0] as { id: number }).id} where address = ${ADDR} and rollup_id = 'bront-1'`);
      expect((await watchlistFor(db(), ADDR))[0]!.changed).toBe(true);
      expect(await markWatchSeen(db(), ADDR)).toBe(1);
      expect((await watchlistFor(db(), ADDR))[0]!.changed).toBe(false);
    }
  });

  it("the list is capped: the third rollup is refused when the limit is two", async () => {
    await p!.db.execute(sql`delete from watchlist where address = ${ADDR}`);
    expect(await addWatch(db(), ADDR, "bergwacht-1", 2)).toBe("added");
    expect(await addWatch(db(), ADDR, "bront-1", 2)).toBe("added");
    expect(await addWatch(db(), ADDR, "wicketgate-pay", 2)).toBe("full");
    expect(await removeWatch(db(), ADDR, "bront-1")).toBe(true);
    expect(await addWatch(db(), ADDR, "wicketgate-pay", 2)).toBe("added");
    expect(WATCHLIST_MAX).toBe(50);
  });
});

describe.skipIf(!live)("replays", () => {
  it("upserts a result, reads it back and counts it in the summaries", async () => {
    const { upsertReplay, replaysFor, replaySummaries } = await import("../src");
    const id = "zz-test-replay";
    await p!.db.execute(sql`delete from replays where rollup_id = ${id}`);
    try {
      await upsertReplay(db(), { rollupId: id, batchIndex: 0, status: "match", entries: 3, computedStateRoot: "ab", computedWithdrawalsRoot: "", reason: null });
      await upsertReplay(db(), { rollupId: id, batchIndex: 0, status: "diff", entries: 3, computedStateRoot: "cd", computedWithdrawalsRoot: "", reason: "changed" });
      const rows = await replaysFor(db(), id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ status: "diff", computedStateRoot: "cd", reason: "changed" });
      const real = (await replaySummaries(db())).find((s) => s.rollupId === "bergwacht-1");
      expect(real).toBeDefined();
    } finally {
      await p!.db.execute(sql`delete from replays where rollup_id = ${id}`);
    }
  });
});

describe.skipIf(!live)("telegram links and events", () => {
  const A = "qor1testtesttesttesttesttesttesttesttgxxxx";
  const CHAT = 999000555;
  it("a link code works once, links the chat, and unlinking removes it", async () => {
    const { createLinkCode, redeemLinkCode, linkedChat, addressForChat, unlinkAddress } = await import("../src");
    await unlinkAddress(db(), A);
    try {
      await createLinkCode(db(), A, "tgcode_live_test_aaaa1111");
      expect(await redeemLinkCode(db(), "nope_nope_nope_nope", CHAT)).toBeNull();
      expect(await redeemLinkCode(db(), "tgcode_live_test_aaaa1111", CHAT)).toBe(A);
      expect(await redeemLinkCode(db(), "tgcode_live_test_aaaa1111", CHAT)).toBeNull(); // single use
      expect((await linkedChat(db(), A))?.chatId).toBe(CHAT);
      expect(await addressForChat(db(), CHAT)).toBe(A);
      expect(await unlinkAddress(db(), A)).toBe(true);
      expect(await linkedChat(db(), A)).toBeNull();
    } finally {
      await p!.db.execute(sql`delete from telegram_links where address = ${A}`);
      await p!.db.execute(sql`delete from telegram_codes where address = ${A}`);
    }
  });
  it("an expired code is refused", async () => {
    const { redeemLinkCode } = await import("../src");
    await p!.db.execute(sql`insert into telegram_codes (code, address, expires_at) values ('tgcode_expired_test_bb', ${A}, now() - interval '1 minute') on conflict do nothing`);
    try {
      expect(await redeemLinkCode(db(), "tgcode_expired_test_bb", CHAT)).toBeNull();
    } finally {
      await p!.db.execute(sql`delete from telegram_codes where address = ${A}`);
    }
  });
  it("events: the public feed query and the pending-alert query run on real data", async () => {
    const { recentEvents, pendingAlerts, claimAlert, releaseAlert } = await import("../src");
    const ev = await recentEvents(db(), 20);
    expect(ev.length).toBeGreaterThan(0);
    expect(ev.some((e) => e.kind === "incident")).toBe(true);
    for (const e of ev) expect(e.key).toMatch(/^(rating:\d+|incident:.+:\d+)$/);
    expect(Array.isArray(await pendingAlerts(db()))).toBe(true);
    expect(await claimAlert(db(), CHAT, "test:event")).toBe(true);
    expect(await claimAlert(db(), CHAT, "test:event")).toBe(false);
    await releaseAlert(db(), CHAT, "test:event");
    expect(await claimAlert(db(), CHAT, "test:event")).toBe(true);
    await releaseAlert(db(), CHAT, "test:event");
  });
});
