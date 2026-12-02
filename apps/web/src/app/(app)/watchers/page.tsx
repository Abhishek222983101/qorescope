import type { Metadata } from "next";
import { Suspense } from "react";
import { Hash } from "@/components/scope/Hash";
import { IncidentList } from "@/components/scope/IncidentList";
import { TimeAgo } from "@/components/scope/TimeAgo";
import { getIncidents, getWatchers } from "@/lib/data";
import { span } from "@/lib/format";

export const metadata: Metadata = {
  title: "Watchers",
  description: "The accounts that prove fraud on QoreChain rollups, ranked by challenges won, with every incident and its transaction.",
};

async function Content() {
  const [watchers, incidents] = await Promise.all([getWatchers(), getIncidents(null, 50)]);
  if (!watchers || !incidents) {
    return (
      <div className="rounded-[10px] border border-hairline bg-surface px-6 py-12 text-center">
        <p className="text-[15px] font-medium">Watcher data is briefly unavailable.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">Nothing was lost. Reload in a moment.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-12">
      <section aria-labelledby="lb">
        <h2 id="lb" className="text-[20px] font-medium">Leaderboard</h2>
        <p className="mt-1 max-w-[62ch] text-[14px] leading-6 text-muted-foreground">A watcher is an account whose fraud challenge was upheld by the chain. Speed is measured from the bad batch to the proof.</p>
        {watchers.length === 0 ? (
          <p className="mt-4 rounded-[10px] border border-hairline bg-surface px-5 py-8 text-[14px] text-muted-foreground">No fraud challenge has been upheld yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[10px] border border-hairline bg-surface" tabIndex={0} role="region" aria-label="Watcher leaderboard">
            <table className="w-full min-w-[680px] text-left text-[13.5px]">
              <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-medium">#</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Account</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Won</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Rollups</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Fastest</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Median</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {watchers.map((w, i) => (
                  <tr key={w.address}>
                    <td className="px-3 py-2.5 font-mono text-[12.5px] text-muted-foreground">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <span className="flex flex-wrap items-center gap-x-2.5">
                        <Hash value={w.address} head={12} tail={5} />
                        {w.label && (w.attributionUrl ? <a href={w.attributionUrl} target="_blank" rel="noreferrer noopener" className="text-[12.5px] underline decoration-hairline-strong underline-offset-4">{w.label}</a> : <span className="text-[12.5px] text-muted-foreground">{w.label}</span>)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{w.won}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{w.rollups}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[12.5px] tabular-nums">{w.fastestSec === null ? "n/a" : w.fastestSec === 0 ? "same tx" : span(w.fastestSec)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[12.5px] tabular-nums">{w.medianSec === null ? "n/a" : w.medianSec === 0 ? "same tx" : span(w.medianSec)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground"><TimeAgo epoch={w.lastSeen} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section aria-labelledby="inc">
        <h2 id="inc" className="text-[20px] font-medium">Every incident</h2>
        <p className="mt-1 max-w-[62ch] text-[14px] leading-6 text-muted-foreground">Newest first. Each row links to its transaction on the explorer. An operator drill is the operator testing its own safety net.</p>
        <div className="mt-4"><IncidentList items={incidents} showRollup /></div>
      </section>
    </div>
  );
}

export default function WatchersPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">Watchers</h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">Optimistic rollups are only safe if someone checks them. These accounts did, and the chain agreed.</p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-[420px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading watchers" />}>
          <Content />
        </Suspense>
      </div>
    </div>
  );
}
