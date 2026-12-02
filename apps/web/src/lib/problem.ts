/** RFC 9457 problem+json. `type` is a stable URL slug; `detail` is one plain sentence and never leaks internals. */
const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://qorescope.vercel.app";

export function problem(status: number, slug: string, title: string, detail?: string, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify({ type: `${BASE}/problems/${slug}`, title, status, ...(detail ? { detail } : {}) }), {
    status,
    headers: { "content-type": "application/problem+json", "cache-control": "no-store", ...headers },
  });
}
