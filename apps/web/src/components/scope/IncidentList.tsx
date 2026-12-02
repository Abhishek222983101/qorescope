import type { IncidentRow } from "@qorescope/db";
import { Hash } from "./Hash";
import { SourceLink } from "./SourceLink";
import { explorerTx, formatQor, span, utc } from "@/lib/format";

const KIND: Record<string, { label: string; hint: string }> = {
  independent: { label: "Outside watcher", hint: "An account other than the batch's submitter proved the fraud." },
  operator: { label: "Operator", hint: "The submitter challenged its own batch." },
  drill: { label: "Operator drill", hint: "The same transaction submitted and challenged the batch." },
};

/** Every upheld fraud challenge, who made it, how fast, and the transaction. Newest first. */
export function IncidentList({ items, showRollup = false }: { items: IncidentRow[]; showRollup?: boolean }) {
  if (items.length === 0) {
    return <p className="rounded-[10px] border border-hairline bg-surface px-5 py-8 text-[14px] text-muted-foreground">No fraud has been proven against this rollup. That is a good sign, and also means its safety net has not been tested here.</p>;
  }
  return (
    <div className="overflow-x-auto rounded-[10px] border border-hairline bg-surface" tabIndex={0} role="region" aria-label="Upheld fraud challenges">
      <table className="w-full min-w-[720px] text-left text-[13.5px]">
        <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-medium">When</th>
            {showRollup && <th scope="col" className="px-3 py-2.5 font-medium">Rollup</th>}
            <th scope="col" className="px-3 py-2.5 font-medium">Batch</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Caught by</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Time to catch</th>
            <th scope="col" className="px-3 py-2.5 text-right font-medium">Slashed (QOR)</th>
            <th scope="col" className="px-3 py-2.5 font-medium">Transaction</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {items.map((i) => {
            const k = KIND[i.kind] ?? { label: i.kind, hint: "" };
            return (
              <tr key={`${i.txHash}`}>
                <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{utc(i.time)}</td>
                {showRollup && <td className="px-3 py-2.5 font-mono text-[12.5px]">{i.rollupId}</td>}
                <td className="px-3 py-2.5 font-mono text-[12.5px]">{i.batchIndex ?? "?"}</td>
                <td className="px-3 py-2.5">
                  <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Hash value={i.challenger} head={12} tail={5} />
                    <span title={k.hint} className="rounded-[4px] border border-hairline-strong px-1.5 text-[11px] text-muted-foreground">{k.label}</span>
                  </span>
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-[12.5px] tabular-nums">{i.secondsToCatch === null ? "n/a" : i.secondsToCatch === 0 ? "same tx" : span(i.secondsToCatch)}</td>
                <td className="px-3 py-2.5 text-right font-mono text-[12.5px] tabular-nums">{i.slashedUqor ? formatQor(i.slashedUqor) : "n/a"}</td>
                <td className="px-3 py-2.5">
                  <SourceLink href={explorerTx(i.txHash)} label="explorer" />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
