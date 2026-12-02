"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Hash } from "./Hash";
import { SourceLink } from "./SourceLink";
import { TimeAgo } from "./TimeAgo";
import { explorerTx } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface FeedItem {
  id: string;
  rollupId: string;
  batchIndex: number;
  verdict: "VALID" | "INVALID";
  signer: string;
  signerEvm: string;
  evmTxHash: string | null;
  feeTxHash: string | null;
  onchainId: string | null;
  blockNumber: number | null;
  createdAt: number;
}

/** The public verdict list. New verdicts are fetched while the tab is visible and fade in at the top. */
export function VerdictFeed({ initial, rollup }: { initial: FeedItem[]; rollup?: string }) {
  const [items, setItems] = useState(initial);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const seen = useRef(new Set(initial.map((i) => i.id)));

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/v1/verdicts?limit=50${rollup ? `&rollup=${rollup}` : ""}`);
        if (!res.ok || stop) {
          await res.text().catch(() => undefined);
          return;
        }
        const j = (await res.json()) as { items: FeedItem[] };
        const added = j.items.filter((i) => !seen.current.has(i.id));
        if (added.length === 0) return;
        for (const a of added) seen.current.add(a.id);
        setItems((cur) => [...added, ...cur]);
        setFresh(new Set(added.map((a) => a.id)));
      } catch {
        /* the next tick tries again */
      }
    };
    const t = setInterval(tick, 20_000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [rollup]);

  if (items.length === 0) {
    return (
      <div className="rounded-[10px] border border-hairline bg-surface px-6 py-12 text-center">
        <p className="text-[15px] font-medium">No verdicts yet.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Be the first: <Link href="/verify" className="underline underline-offset-4">verify a batch</Link>, then sign your verdict in QoreX.
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-[10px] border border-hairline bg-surface" tabIndex={0} role="region" aria-label="Published verdicts">
      <table className="w-full min-w-[860px] text-left text-[13.5px]">
        <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-medium">When</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Rollup</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Batch</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Verdict</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Signed by</th>
            <th scope="col" className="px-3 py-2.5 font-medium">On chain</th>
            <th scope="col" className="px-3 py-2.5 font-medium"><span className="sr-only">Check it yourself</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {items.map((v) => (
            <tr key={v.id} className={cn(fresh.has(v.id) && "animate-[fadeIn_600ms_ease-out] motion-reduce:animate-none")}>
              <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground"><TimeAgo epoch={v.createdAt} /></td>
              <td className="px-3 py-2.5"><Link href={`/rollups/${v.rollupId}`} className="font-mono text-[12.5px] underline decoration-hairline-strong underline-offset-4 hover:text-foreground">{v.rollupId}</Link></td>
              <td className="px-3 py-2.5 font-mono text-[12.5px]">{v.batchIndex}</td>
              <td className="px-3 py-2.5"><span className={cn("rounded-[4px] border px-1.5 py-0.5 font-mono text-[11.5px]", v.verdict === "VALID" ? "border-[var(--good)] text-[var(--good)]" : "border-[var(--risk)] text-[var(--risk)]")}>{v.verdict}</span></td>
              <td className="px-3 py-2.5"><Hash value={v.signer} head={10} tail={5} /></td>
              <td className="px-3 py-2.5">
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {v.evmTxHash && <SourceLink href={explorerTx(v.evmTxHash)} label="verdict tx" />}
                  {v.feeTxHash && <SourceLink href={explorerTx(v.feeTxHash)} label="payment tx" />}
                </span>
              </td>
              <td className="px-3 py-2.5 text-right"><Link href={`/verify?rollup=${v.rollupId}&batch=${v.batchIndex}`} className="whitespace-nowrap text-[13px] underline decoration-hairline-strong underline-offset-4 hover:text-foreground">Re-check</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
