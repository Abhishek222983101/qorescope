import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

/** Applies migrations/*.sql in order, once each (tracked in _qs_migrations). Uses the unpooled URL. */
const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, "..", "migrations");
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set");
const sql = neon(url);

await sql`create table if not exists _qs_migrations (name text primary key, applied_at timestamptz not null default now())`;
const done = new Set((await sql`select name from _qs_migrations`).map((r) => r.name as string));
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
for (const f of files) {
  if (done.has(f)) continue;
  const text = readFileSync(join(dir, f), "utf8");
  const statements = text.split("--> statement-breakpoint").map((s) => s.trim()).filter(Boolean);
  for (const s of statements) await sql.query(s);
  await sql`insert into _qs_migrations (name) values (${f})`;
  console.log("applied", f);
}
console.log("migrations up to date");
