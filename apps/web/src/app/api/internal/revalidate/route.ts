import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { problem } from "@/lib/problem";

const ALLOWED = new Set(["rollups", "stats", "watchers", "verdicts"]);

function authorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || got.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}

/** Called by the indexer after each run so pages drop their cache. Bearer CRON_SECRET only. */
export async function POST(req: Request) {
  if (!authorised(req)) return problem(401, "unauthorised", "Not allowed");
  let body: { tags?: unknown } = {};
  try {
    body = (await req.json()) as { tags?: unknown };
  } catch {
    return problem(400, "bad-body", "Expected JSON");
  }
  const tags = Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === "string" && (ALLOWED.has(t) || /^rollup:[a-z0-9-]{1,64}$/.test(t))) : [];
  if (tags.length === 0) return problem(400, "bad-tags", "No valid tags", `Allowed: ${[...ALLOWED].join(", ")}, rollup:<id>`);
  for (const t of tags) revalidateTag(t, "max");
  return Response.json({ revalidated: tags });
}
