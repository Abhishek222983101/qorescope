"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Minus, X } from "lucide-react";
import type { BatchRow } from "@qorescope/db";
import { Hash } from "./Hash";
import { SourceLink } from "./SourceLink";
import { explorerTx, nf, utc } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS: Record<string, string> = { finalized: "Finalized", pending: "In challenge window", rejected: "Rejected" };

/** The result of re-running this batch's posted inputs ourselves and comparing the roots with the chain's. */
function Replay({ r, challenged }: { r: BatchRow["replay"]; challenged: boolean }) {
  if (r?.status === "match") return <span className="inline-flex items-center gap-1 text-[12.5px] text-[var(--good)]" title="We re-ran this batch from the chain's posted data and got exactly the roots the chain recorded."><Check className="size-4" strokeWidth={2.25} aria-hidden /> matches</span>;
  if (r?.status === "diff") return <span className="inline-flex items-center gap-1 text-[12.5px] text-[var(--risk)]" title={r.reason ?? undefined}><X className="size-4" strokeWidth={2.25} aria-hidden /> differs{challenged ? " (challenged)" : ""}</span>;
  if (r?.status === "unavailable") return <span className="inline-flex items-center gap-1 text-[12.5px] text-muted-foreground" title={r.reason ?? undefined}><Minus className="size-4" strokeWidth={1.75} aria-hidden /> can&apos;t replay<span className="sr-only">: {r.reason}</span></span>;
  return <span className="text-[12.5px] text-muted-foreground" title="This rollup has not been re-executed yet.">not yet</span>;
}

/** Newest batches first. Each anchored batch links to the receipt check. More load from the public API. */
export function BatchTable({ rollupId, initial, nextCursor }: { rollupId: string; initial: BatchRow[]; nextCursor: number | null }) {
  const [items, setItems] = useState(initial);
  const [cursor, setCursor] = useState(nextCursor);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function more() {
    if (cursor === null || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch(`/api/v1/rollups/${encodeURIComponent(rollupId)}/batches?cursor=${cursor}&limit=50`);
      if (!res.ok) {
        await res.text().catch(() => undefined);
        throw new Error(String(res.status));
      }
      const page = (await res.json()) as { items: BatchRow[]; nextCursor: number | null };
      setItems((x) => [...x, ...page.items]);
      setCursor(page.nextCursor);
    } catch {
      setErr("Could not load more batches. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (items.length === 0) return <p className="rounded-[10px] border border-hairline bg-surface px-5 py-8 text-[14px] text-muted-foreground">This rollup has not posted a batch.</p>;
  return (
    <div>
      <div className="overflow-x-auto rounded-[10px] border border-hairline bg-surface" tabIndex={0} role="region" aria-label="Batches">
        <table className="w-full min-w-[900px] text-left text-[13.5px]">
          <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2.5 font-medium">Batch</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Submitted</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Txs</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Anchored</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Re-executed</th>
              <th scope="col" className="px-3 py-2.5 font-medium">State root</th>
              <th scope="col" className="px-3 py-2.5 font-medium">Source</th>
              <th scope="col" className="px-3 py-2.5 text-right font-medium">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {items.map((b) => (
              <tr key={b.batchIndex}>
                <td className="px-3 py-2.5 font-mono text-[12.5px] tabular-nums">{nf.format(b.batchIndex)}</td>
                <td className={cn("px-3 py-2.5", b.status === "rejected" && "text-[var(--risk)]")}>{STATUS[b.status] ?? b.status}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{utc(b.submittedAt)}</td>
                <td className="px-3 py-2.5 text-right font-mono text-[12.5px] tabular-nums">{b.txCount ?? "?"}</td>
                <td className="px-3 py-2.5">
                  {b.anchored ? <Check className="size-4 text-[var(--good)]" strokeWidth={2.25} aria-label="Anchored" /> : <Minus className="size-4 text-muted-foreground" strokeWidth={1.75} aria-label="Not anchored" />}
                </td>
                <td className="px-3 py-2.5"><Replay r={b.replay} challenged={b.challenged} /></td>
                <td className="px-3 py-2.5">{b.stateRoot ? <Hash value={b.stateRoot} head={8} tail={6} /> : <span className="text-muted-foreground">none</span>}</td>
                <td className="px-3 py-2.5">{b.submitTxHash ? <SourceLink href={explorerTx(b.submitTxHash)} label="tx" /> : <span className="text-muted-foreground">n/a</span>}</td>
                <td className="px-3 py-2.5 text-right">
                  {b.anchored && b.status !== "rejected" ? (
                    <Link href={`/verify?rollup=${encodeURIComponent(rollupId)}&batch=${b.batchIndex}`} className="inline-flex h-8 items-center rounded-[6px] border border-hairline-strong px-2.5 text-[13px] hover:bg-muted">
                      Verify
                    </Link>
                  ) : (
                    <span className="text-[12px] text-muted-foreground">{b.status === "rejected" ? "rejected" : "not anchored"}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-3">
        {cursor !== null ? (
          <button type="button" onClick={more} disabled={busy} className="inline-flex h-10 items-center rounded-[8px] border border-hairline-strong px-4 text-[14px] hover:bg-muted disabled:opacity-60">
            {busy ? "Loading…" : "Load older batches"}
          </button>
        ) : (
          <p className="text-[13px] text-muted-foreground">That is every batch this rollup has posted.</p>
        )}
        {err && <p role="alert" className="text-[13px] text-[var(--risk)]">{err}</p>}
      </div>
    </div>
  );
}
