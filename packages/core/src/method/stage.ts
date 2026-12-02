import type { Level, Petal, PetalId, RateInput, Stage } from "./types";

type P = Record<PetalId, Petal>;
const is = (p: Petal, ...l: Level[]) => l.includes(p.level);

/** METHOD §3. Returns the stage and plain-language gaps to the next one. */
export function stageOf(i: RateInput, p: P): { stage: Stage; missingForNext: string[] } {
  const miss: string[] = [];

  // "Under review": nothing to judge yet (no batch ever, or a petal we cannot evaluate).
  if (i.batchCount === 0 || is(p.sv, "none") || is(p.pq, "none")) {
    if (i.batchCount === 0) miss.push("Post at least one batch.");
    if (is(p.sv, "none")) miss.push("Report a proof system so state validation can be judged.");
    if (is(p.pq, "none")) miss.push("Anchor batches so the settlement receipt can be checked.");
    return { stage: "review", missingForNext: miss };
  }
  // Stage 0 is the baseline for any rollup that has settled batches; its own requirements show up as gaps.
  if (is(p.da, "red")) miss.push("Keep batch data on QoreChain.");
  if (is(p.sv, "red")) miss.push("Put a fraud or validity proof system in place that the chain can check.");

  const s1: [boolean, string][] = [
    [is(p.sv, "green"), "Get an outside watcher to prove a wrong batch at least once."],
    [is(p.pq, "green", "yellow"), "Anchor batches with ML-DSA-87 and pass the settlement receipt check."],
    [is(p.exit, "green", "yellow"), "Set a challenge window of at least one hour or pay out a withdrawal."],
    [!is(p.prop, "red"), "Resume posting batches regularly."],
    [i.incidents.independentLast30d >= 1, "Show outside-watcher activity on this rollup within the last 30 days."],
  ];
  const gaps1 = s1.filter(([ok]) => !ok).map(([, m]) => m);
  if (gaps1.length || miss.length) return { stage: "0", missingForNext: [...miss, ...gaps1] };

  const gaps2: string[] = [];
  const names: Record<PetalId, string> = { sv: "state validation", da: "data availability", exit: "exit window", seq: "sequencer failure", prop: "proposer failure", pq: "post-quantum settlement" };
  for (const id of Object.keys(p) as PetalId[]) if (!is(p[id], "green")) gaps2.push(`Raise ${names[id]} to green.`);
  if (i.withdrawalsPaid < 1) gaps2.push("Pay out at least one withdrawal on chain.");
  if (i.incidents.upheldLast7d > 0) gaps2.push("Go 7 days without an upheld fraud challenge against this rollup.");
  if (gaps2.length) return { stage: "1", missingForNext: gaps2 };
  return { stage: "2", missingForNext: [] };
}
