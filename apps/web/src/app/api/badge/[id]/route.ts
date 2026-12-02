import { badgeSvg, COLOR } from "@/lib/badge";
import { getRollup } from "@/lib/data";
import { ROLLUP_ID } from "@/lib/ids";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id: raw } = await ctx.params;
  const id = raw.replace(/\.svg$/, "");
  const headers = { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=3600", "access-control-allow-origin": "*", "x-content-type-options": "nosniff" };
  const rl = await rateLimit("badge", `ip:${clientIp(req)}`);
  if (!rl.ok) return new Response(badgeSvg("Qorescope", "busy", "#5d6573"), { status: 429, headers: { ...headers, "cache-control": "no-store", "retry-after": String(rl.retryAfter) } });
  if (!ROLLUP_ID.test(id)) return new Response(badgeSvg("Qorescope", "invalid id", "#5d6573"), { status: 400, headers: { ...headers, "cache-control": "no-store" } });
  let d;
  try {
    d = await getRollup(id);
  } catch {
    return new Response(badgeSvg("Qorescope", "unavailable", "#5d6573"), { status: 503, headers: { ...headers, "cache-control": "no-store" } });
  }
  if (!d) return new Response(badgeSvg("Qorescope", "not tracked", "#5d6573"), { status: 404, headers: { ...headers, "cache-control": "public, s-maxage=60" } });
  const value = d.stage === "review" ? "under review" : `Stage ${d.stage} · ${d.grade ?? "?"}`;
  return new Response(badgeSvg("Qorescope", value, COLOR[d.stage] ?? COLOR.review!), { headers });
}
