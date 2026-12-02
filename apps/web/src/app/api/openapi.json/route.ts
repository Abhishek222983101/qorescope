import { openapi } from "@/lib/openapi";

export function GET(req: Request) {
  return new Response(JSON.stringify(openapi(new URL(req.url).origin), null, 2), { headers: { "content-type": "application/json", "cache-control": "public, s-maxage=300", "access-control-allow-origin": "*" } });
}
