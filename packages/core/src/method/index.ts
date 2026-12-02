import { petalDA, petalExit, petalProp, petalPQ, petalSeq, petalSV } from "./petals";
import { grade, score } from "./score";
import { stageOf } from "./stage";
import type { Petal, PetalId, RateInput, Rating } from "./types";

export * from "./types";
export { petalDA, petalExit, petalProp, petalPQ, petalSeq, petalSV, stageOf, score, grade };

/** Deterministic: the same input always yields the same rating. */
export function rate(i: RateInput): Rating {
  const petals = { sv: petalSV(i), da: petalDA(i), exit: petalExit(i), seq: petalSeq(i), prop: petalProp(i), pq: petalPQ(i) } satisfies Record<PetalId, Petal>;
  const { stage, missingForNext } = stageOf(i, petals);
  const s = score(petals);
  const fundsAtRisk = (Object.values(petals) as Petal[])
    .filter((p) => p.level === "red" || p.level === "yellow")
    .sort((a, b) => (a.level === b.level ? 0 : a.level === "red" ? -1 : 1))
    .map((p) => p.reason);
  return {
    methodVersion: "m1",
    stage,
    score: s,
    grade: grade(s, stage, i.status),
    petals,
    missingForNext,
    fundsAtRisk,
    track: {
      batches: i.batchCount,
      lastBatchAgeH: i.lastBatchAgeH,
      upheld: i.incidents.upheld,
      independent: i.incidents.independent,
      drill: i.incidents.drill,
      operator: i.incidents.operator,
      withdrawalsPaid: i.withdrawalsPaid,
      medianCatchSec: i.incidents.medianCatchSec,
      anchoredRecent: i.anchoredRecent,
      windowBatches: i.windowBatches,
    },
  };
}
