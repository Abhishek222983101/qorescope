import { sameOrigin } from "@/lib/auth-logic";
import { problem } from "@/lib/problem";
import { clearCookie } from "@/lib/session";

export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!sameOrigin(req.headers.get("origin"), url.host)) return problem(403, "bad-origin", "Cross-site request refused");
  return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": clearCookie(url.protocol === "https:") } });
}
