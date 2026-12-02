import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

function url(unpooled = false): string {
  const u = unpooled ? process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL : process.env.DATABASE_URL;
  if (!u) throw new Error("DATABASE_URL is not set");
  return u;
}

let httpDb: ReturnType<typeof drizzleHttp<typeof schema>> | undefined;
/** HTTP driver: one-shot queries from route handlers and server components. */
export function db() {
  httpDb ??= drizzleHttp(neon(url()), { schema });
  return httpDb;
}

/** WebSocket pool: transactions, advisory locks, multi-statement work (worker, scripts). */
export function pool() {
  neonConfig.webSocketConstructor = ws;
  const p = new Pool({ connectionString: url(true) });
  // Neon closes idle connections (57P01). Without a handler that crashes the process; the pool reconnects on next use.
  p.on("error", (e: Error) => console.error(JSON.stringify({ evt: "pg-pool-error", error: e.message })));
  return { db: drizzlePool(p, { schema }), pool: p, end: () => p.end() };
}

export { schema };
