import { createHash } from "node:crypto";
// The pure rating engine only. Importing the core package root would pull in the RDK and its chain dependencies.
import { rate, type Rating } from "@qorescope/core/method";
import { desc, eq, sql } from "drizzle-orm";
import { loadRateInputs } from "./queries/rate-input";
import * as schema from "./schema";

type Db = Parameters<typeof loadRateInputs>[0] & {
  select: (...a: never[]) => never;
  insert: (...a: never[]) => never;
  update: (...a: never[]) => never;
};

/** What counts as a change worth a history row: stage, score, grade and each petal's colour. Ages and counts do not. */
export function ratingFingerprint(r: Rating): string {
  const levels = Object.fromEntries(Object.entries(r.petals).map(([k, p]) => [k, p.level]));
  return createHash("sha256").update(JSON.stringify({ m: r.methodVersion, s: r.stage, n: r.score, g: r.grade, l: levels })).digest("hex");
}

/**
 * Rate every rollup and store the result. A new history row is written only when the fingerprint changes;
 * otherwise the latest row's details (inputs, track record) are refreshed in place.
 */
export async function computeAndStoreRatings(db: any, asOf = new Date(), onlyId?: string): Promise<{ rated: number; changed: number }> {
  const inputs = await loadRateInputs(db as Db, asOf, onlyId);
  let changed = 0;
  for (const input of inputs) {
    const r = rate(input);
    const fp = ratingFingerprint(r);
    const [latest] = await db.select().from(schema.ratings).where(eq(schema.ratings.rollupId, input.rollupId)).orderBy(desc(schema.ratings.computedAt), desc(schema.ratings.id)).limit(1);
    const values = { stage: r.stage, score: r.score, grade: r.grade, petals: r.petals, track: { ...r.track, fundsAtRisk: r.fundsAtRisk }, missingForNext: r.missingForNext };
    if (latest && latest.inputsHash === fp) {
      await db.update(schema.ratings).set(values).where(eq(schema.ratings.id, latest.id));
    } else {
      await db.insert(schema.ratings).values({ rollupId: input.rollupId, methodVersion: r.methodVersion, inputsHash: fp, ...values });
      changed++;
    }
  }
  return { rated: inputs.length, changed };
}

