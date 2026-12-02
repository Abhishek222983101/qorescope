/** Freezes today's RateInputs (from Neon) into packages/core/fixtures/rate-inputs.json for regression tests. */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadRateInputs, pool } from "@qorescope/db";

const { db, end } = pool();
const inputs = await loadRateInputs(db as never, new Date());
const file = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "core", "fixtures", "rate-inputs.json");
writeFileSync(file, JSON.stringify(inputs, null, 1));
console.log("wrote", inputs.length, "inputs →", file);
await end();
