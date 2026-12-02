import { incidentText, ratingText, SITE } from "@qorescope/core";
import { db, recentEvents } from "@qorescope/db";
import { handle } from "@/lib/api";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const iso = (sec: number) => new Date(sec * 1000).toISOString();

/** An Atom feed of rating changes and upheld fraud challenges, newest first, for any feed reader. No account needed. */
export async function GET(req: Request) {
  return handle(req, { cache: "public, s-maxage=300, stale-while-revalidate=900" }, async () => {
    const events = await recentEvents(db() as never, 60);
    const entries = events.map((e) => {
      const title = e.kind === "rating" ? `${e.rollupId}: ${e.to.stage === "review" ? "under review" : `Stage ${e.to.stage}`} · ${e.to.grade ?? "no grade"}` : `Fraud proven on ${e.rollupId}${e.batchIndex === null ? "" : `, batch ${e.batchIndex}`}`;
      const text = e.kind === "rating" ? ratingText({ rollupId: e.rollupId, from: e.from, to: e.to }) : incidentText(e);
      return `<entry><id>tag:qorescope.vercel.app,2026:${esc(e.key)}</id><title>${esc(title)}</title><updated>${iso(e.at)}</updated><link href="${SITE}/rollups/${esc(e.rollupId)}"/><summary>${esc(text)}</summary></entry>`;
    });
    const updated = events[0] ? iso(events[0].at) : iso(Math.floor(Date.now() / 1000));
    const xml = `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><id>tag:qorescope.vercel.app,2026:feed</id><title>Qorescope: rating changes and fraud proven</title><subtitle>Every time a QoreChain rollup changes stage or grade, or the chain upholds a fraud challenge.</subtitle><updated>${updated}</updated><link rel="self" href="${SITE}/api/v1/feed"/><link href="${SITE}/rollups"/>${entries.join("")}</feed>`;
    return new Response(xml, { headers: { "content-type": "application/atom+xml; charset=utf-8", "cache-control": "public, s-maxage=300, stale-while-revalidate=900" } });
  });
}
