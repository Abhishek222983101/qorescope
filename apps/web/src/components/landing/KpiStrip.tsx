import Link from "next/link";
import { getStats } from "@/lib/data";
import { nf } from "@/lib/format";

/** Four live counters, each with where it comes from. Numbers are read from the indexer's database, never typed in, and rendered as plain text so they are right with no JavaScript and under reduced motion. */
export async function KpiStrip() {
  const s = await getStats();
  const items = s
    ? [
        { n: s.rollups, label: "rollups tracked", href: "/rollups", src: "board" },
        { n: s.batches, label: "batches indexed", href: "/rollups", src: "per rollup" },
        { n: s.receiptsValid, label: "settlement receipts re-verified", href: "/verify", src: "verify" },
        { n: s.upheld, label: "bad batches proven and slashed", href: "/watchers", src: "watchers" },
      ]
    : [];
  const asOf = s?.lastIndexedAt ? new Date(s.lastIndexedAt).toISOString().replace("T", " ").slice(0, 16) + " UTC" : null;
  return (
    <section aria-label="Live counters" className="border-t border-hairline">
      <div className="mx-auto w-full max-w-[1200px] border-x border-hairline">
        {s ? (
          <>
            <ul className="grid grid-cols-2 divide-x divide-y divide-hairline md:grid-cols-4 md:divide-y-0">
              {items.map((it) => (
                <li key={it.label} className="px-5 py-6 md:px-8 md:py-8">
                  <p className="font-mono text-[34px] leading-none tracking-[-0.02em] tabular-nums md:text-[44px]">
                    {nf.format(it.n)}
                  </p>
                  <p className="mt-3 text-[14px] leading-5 text-muted-foreground">{it.label}</p>
                  <Link href={it.href} className="mt-2 inline-block text-[12px] text-muted-foreground underline decoration-hairline-strong underline-offset-4 hover:text-foreground">
                    source: {it.src}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="border-t border-hairline px-5 py-3 font-mono text-[12px] text-muted-foreground md:px-8">
              Indexed from QoreChain testnet{asOf ? ` · last run ${asOf}` : ""} · method m1
            </p>
          </>
        ) : (
          <p className="px-5 py-6 text-[14px] text-muted-foreground md:px-8">Live counters are loading. The board has the same data.</p>
        )}
      </div>
    </section>
  );
}
