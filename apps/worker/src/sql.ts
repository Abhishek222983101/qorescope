/** Dev helper: run one read query against Neon and print rows.  pnpm --filter @qorescope/worker sql "select ..." */
import { neon } from "@neondatabase/serverless";
const q = process.argv[2];
if (!q) throw new Error('usage: sql "<query>"');
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const rows = await neon(url).query(q);
console.table(rows);
