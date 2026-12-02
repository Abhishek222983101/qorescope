import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { batchesPage, boardRows, db, health, incidentsFeed, livenessSeries, ratingHistory, rollupDetail, watcherBoard, type BoardRow, type Health, type IncidentRow, type RollupDetail, type VerifyOption, type WatcherRow } from "@qorescope/db";
import { replaysFor, replaySummaries, verdictCounts, verdictFeed, verifyOptions } from "@qorescope/db";
import { sql } from "drizzle-orm";

/**
 * Server-side reads for the landing and app pages. Everything comes from Neon (the indexer's copy of the chain);
 * pages never call the chain. Cached for a few minutes; a failed read returns null so a page can still render.
 */
async function rows<T>(q: ReturnType<typeof sql>): Promise<T[] | null> {
  try {
    const res = await db().execute(q);
    return res.rows as T[];
  } catch (e) {
    console.error(JSON.stringify({ evt: "db-read-failed", error: e instanceof Error ? e.message : String(e) }));
    return null;
  }
}

export interface Stats {
  rollups: number;
  batches: number;
  receiptsValid: number;
  upheld: number;
  independent: number;
  watchers: number;
  lastIndexedAt: string | null;
}

export async function getStats(): Promise<Stats | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stats");
  const r = await rows<{ rollups: number; batches: number; receipts_valid: number; upheld: number; independent: number; watchers: number; last_indexed: string | null }>(sql`
    select (select count(*) from rollups)::int rollups, (select count(*) from batches)::int batches,
           (select count(*) from receipts where valid)::int receipts_valid,
           (select count(*) from incidents)::int upheld,
           (select count(*) from incidents where challenger_kind = 'independent')::int independent,
           (select count(*) from watchers)::int watchers,
           (select max(finished_at) from indexer_runs where status in ('ok','partial'))::text last_indexed`);
  const x = r?.[0];
  return x ? { rollups: x.rollups, batches: x.batches, receiptsValid: x.receipts_valid, upheld: x.upheld, independent: x.independent, watchers: x.watchers, lastIndexedAt: x.last_indexed } : null;
}

/** Batches submitted per day over the last `days` days (today is partial). */
export async function getDailyBatches(days = 12): Promise<{ day: string; n: number }[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stats");
  const r = await rows<{ d: string; n: number }>(sql`
    select to_char(d, 'YYYY-MM-DD') d, coalesce(c.n, 0)::int n
    from generate_series(((now() at time zone 'utc')::date - ${days - 1}::int)::timestamp, (now() at time zone 'utc')::date::timestamp, interval '1 day') d
    left join (select (time at time zone 'utc')::date as dy, count(*) as n from submissions group by 1) c on c.dy = d::date
    order by d`);
  return r ? r.map((x) => ({ day: x.d, n: x.n })) : null;
}

export interface HeroFacts {
  bergwacht: { stage: string; grade: string | null; anchored: number; window: number; upheld: number } | null;
  topWatchers: { address: string; won: number }[];
  independent: number;
  upheld: number;
}

/** The real values the landing hero shows in its example questions. */
export async function getHeroFacts(): Promise<HeroFacts | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("stats", "rollups");
  const b = await rows<{ stage: string; grade: string | null; track: { anchoredRecent: number; windowBatches: number; upheld: number } }>(sql`
    select stage, grade, track from current_ratings where rollup_id = 'bergwacht-1'`);
  const w = await rows<{ address: string; won: number }>(sql`select address, challenges_won::int won from watchers order by challenges_won desc, address limit 3`);
  const t = await rows<{ upheld: number; independent: number }>(sql`select count(*)::int upheld, (count(*) filter (where challenger_kind = 'independent'))::int independent from incidents`);
  if (!b || !w || !t) return null;
  const x = b[0];
  return {
    bergwacht: x ? { stage: x.stage, grade: x.grade, anchored: x.track.anchoredRecent, window: x.track.windowBatches, upheld: x.track.upheld } : null,
    topWatchers: w,
    independent: t[0]?.independent ?? 0,
    upheld: t[0]?.upheld ?? 0,
  };
}

export interface PreviewRollup {
  id: string;
  stage: string;
  grade: string | null;
  score: number;
  levels: Record<string, string>;
  facts: string[];
}

/** Two contrasting rollups for "Same configuration. Different behaviour.": the best rated and the most-red one. */
export async function getPreviewRollups(): Promise<{ best: PreviewRollup; worst: PreviewRollup } | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups");
  const r = await rows<{ rollup_id: string; stage: string; grade: string | null; score: number; petals: Record<string, { level: string; reason: string }>; track: { batches: number; upheld: number; withdrawalsPaid: number; anchoredRecent: number; windowBatches: number; independent: number } }>(sql`
    select c.rollup_id, c.stage, c.grade, c.score, c.petals, c.track
    from current_ratings c join rollups r on r.id = c.rollup_id
    where c.stage <> 'review' and r.settlement_mode = 'optimistic' and r.status = 'active'
    order by case c.stage when '2' then 2 when '1' then 1 else 0 end desc, c.score desc, c.rollup_id`);
  if (!r || r.length < 2) return null;
  const pick = (x: (typeof r)[number]): PreviewRollup => {
    const levels = Object.fromEntries(Object.entries(x.petals).map(([k, p]) => [k, p.level]));
    const t = x.track;
    return {
      id: x.rollup_id,
      stage: x.stage,
      grade: x.grade,
      score: x.score,
      levels,
      facts: [
        `${t.anchoredRecent} of ${t.windowBatches} recent batches anchored`,
        `${t.upheld} fraud challenge${t.upheld === 1 ? "" : "s"} upheld, ${t.independent} by outside watchers`,
        `${t.withdrawalsPaid} withdrawal${t.withdrawalsPaid === 1 ? "" : "s"} paid on chain`,
      ],
    };
  };
  const best = r[0]!;
  const worst = [...r].reverse().find((x) => x.rollup_id !== best.rollup_id) ?? r[r.length - 1]!;
  return { best: pick(best), worst: pick(worst) };
}

/* ───────── app pages and the public API (same cached reads) ───────── */

async function safe<T>(label: string, f: () => Promise<T>): Promise<T | null> {
  try {
    return await f();
  } catch (e) {
    console.error(JSON.stringify({ evt: "db-read-failed", label, error: e instanceof Error ? e.message : String(e) }));
    return null;
  }
}
const ex = () => db() as never;

export async function getBoard(): Promise<BoardRow[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups");
  return safe("board", () => boardRows(ex()));
}

export async function getRollup(id: string): Promise<RollupDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups", `rollup:${id}`);
  return safe("rollup", () => rollupDetail(ex(), id));
}

export async function getBatches(id: string, cursor: number | null, limit = 50) {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups", `rollup:${id}`);
  return safe("batches", () => batchesPage(ex(), id, cursor, limit));
}

export async function getIncidents(rollupId: string | null, limit = 50): Promise<IncidentRow[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups", "watchers");
  return safe("incidents", () => incidentsFeed(ex(), { rollupId: rollupId ?? undefined, limit }));
}

export async function getWatchers(): Promise<WatcherRow[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("watchers");
  return safe("watchers", () => watcherBoard(ex()));
}

export async function getHistory(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups", `rollup:${id}`);
  return safe("history", () => ratingHistory(ex(), id));
}

export async function getLiveness(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups", `rollup:${id}`);
  return safe("liveness", () => livenessSeries(ex(), id, 30));
}

/** Not cached: freshness is the point. */
export async function getHealth(): Promise<Health | null> {
  return safe("health", () => health(ex()));
}

export async function getVerifyOptions(): Promise<VerifyOption[] | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("rollups");
  return safe("verify-options", () => verifyOptions(ex()));
}

/** Published verdicts for the feed and API. Short cache: a new verdict should appear within a minute. */
export async function getVerdictFeed(rollupId: string | null, before: number | undefined, limit: number) {
  "use cache";
  cacheLife("seconds");
  cacheTag("verdicts");
  const f = await safe("verdict-feed", () => verdictFeed(ex(), { rollupId: rollupId ?? undefined, before, limit }));
  return f ? { items: f.items.map((v) => ({ id: v.id, rollupId: v.rollupId, batchIndex: v.batchIndex, verdict: v.verdict, receiptHash: v.receiptHash, signer: v.signerQor, signerEvm: v.signerEvm, evmTxHash: v.evmTxHash, feeTxHash: v.feeTxHash, onchainId: v.onchainId, blockNumber: v.blockNumber, createdAt: v.createdAt })), next: f.next } : null;
}

export async function getVerdictCounts() {
  "use cache";
  cacheLife("seconds");
  cacheTag("verdicts");
  return safe("verdict-counts", () => verdictCounts(ex()));
}

/** Re-execution results for one rollup: a summary and one row per batch. */
export async function getReplay(rollupId: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("replays", `rollup:${rollupId}`);
  const [rows, sums] = await Promise.all([safe("replay-rows", () => replaysFor(ex(), rollupId)), safe("replay-sum", () => replaySummaries(ex()))]);
  if (!rows || !sums) return null;
  const s = sums.find((x) => x.rollupId === rollupId);
  return { summary: s ? { match: s.match, diff: s.diff, unavailable: s.unavailable, notAttempted: s.notAttempted, checkedAt: s.checkedAt } : null, batches: rows };
}

/** Totals across every rollup, for /proof and the README. */
export async function getReplayTotals() {
  "use cache";
  cacheLife("minutes");
  cacheTag("replays");
  const sums = await safe("replay-totals", () => replaySummaries(ex()));
  if (!sums) return null;
  const t = sums.reduce((a, x) => ({ match: a.match + x.match, diff: a.diff + x.diff, unavailable: a.unavailable + x.unavailable, notAttempted: a.notAttempted + x.notAttempted, rollupsReplayed: a.rollupsReplayed + (x.match + x.diff > 0 ? 1 : 0), rollupsFullyMatched: a.rollupsFullyMatched + (x.match > 0 && x.diff === 0 && x.unavailable === 0 && x.notAttempted === 0 ? 1 : 0) }), { match: 0, diff: 0, unavailable: 0, notAttempted: 0, rollupsReplayed: 0, rollupsFullyMatched: 0 });
  return { ...t, rollups: sums.length };
}
