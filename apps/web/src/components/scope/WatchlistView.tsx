"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Wallet } from "lucide-react";
import { GradePill, StageBadge } from "./badges";
import { useSession } from "./SessionProvider";
import { StarButton } from "./StarButton";
import { TelegramCard } from "./TelegramCard";
import { utc } from "@/lib/format";

interface Item {
  rollupId: string;
  stage: string;
  grade: string | null;
  score: number;
  seen: { stage: string; grade: string | null; score: number } | null;
  changed: boolean;
  since: number;
}

const stageText = (s: string) => (s === "review" ? "under review" : `Stage ${s}`);

/** The signed-in person's watchlist. Opening it counts as having seen the changes, which clears the banner afterwards. */
export function WatchlistView() {
  const s = useSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const cleared = useRef(false);

  useEffect(() => {
    if (!s.ready || !s.address) return;
    let live = true;
    (async () => {
      try {
        const r = await fetch("/api/v1/watchlist", { cache: "no-store" });
        if (!live) return;
        if (!r.ok) {
          await r.text().catch(() => undefined);
          return setFailed(true);
        }
        setItems(((await r.json()) as { items: Item[] }).items);
        // The list above keeps its "changed" marks for this visit; the flags are cleared on the server for the next one.
        if (!cleared.current) {
          cleared.current = true;
          void s.clearChanged();
        }
      } catch {
        if (live) setFailed(true);
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.ready, s.address]);

  if (!s.ready) return <div className="h-40 animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading" />;

  if (!s.address) {
    return (
      <div className="max-w-[56ch] rounded-[10px] border border-hairline bg-surface p-6">
        <h2 className="text-[17px] font-medium">Sign in to keep a watchlist</h2>
        <p className="mt-2 text-[14px] leading-6 text-muted-foreground">
          Star the rollups you care about. Next time you visit, Qorescope tells you if any of them changed stage or grade. Signing in uses a message signed in QoreX. It sends no transaction and costs nothing.
        </p>
        {s.error && <p role="alert" className="mt-3 text-[13.5px] text-[var(--risk)]">{s.error}</p>}
        <button type="button" onClick={() => void s.signIn()} disabled={s.busy} className="mt-4 inline-flex h-11 items-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90 disabled:opacity-60">
          <Wallet className="size-4" strokeWidth={1.75} aria-hidden /> {s.busy ? "Check QoreX…" : "Sign in with QoreX"}
        </button>
      </div>
    );
  }

  if (failed) return <p className="text-[14px] text-muted-foreground">Your watchlist is briefly unavailable. Reload in a moment.</p>;
  if (!items) return <div className="h-40 animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading your watchlist" />;

  if (items.length === 0) {
    return (
      <div>
        <TelegramCard />
      <div className="max-w-[56ch] rounded-[10px] border border-hairline bg-surface p-6">
        <h2 className="text-[17px] font-medium">You are not watching anything yet</h2>
        <p className="mt-2 text-[14px] leading-6 text-muted-foreground">Press the star next to any rollup on the board.</p>
        <Link href="/rollups" className="mt-4 inline-flex h-11 items-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90">
          Open the board <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden />
        </Link>
      </div>
      </div>
    );
  }
  return (
    <>
    <TelegramCard />
    <ul className="grid gap-3" aria-label="Rollups you watch">
      {items.map((i) => (
        <li key={i.rollupId} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] border border-hairline bg-surface p-4">
          <StarButton rollupId={i.rollupId} />
          <Link href={`/rollups/${i.rollupId}`} className="font-mono text-[14.5px] font-medium underline decoration-hairline-strong underline-offset-4 hover:text-foreground">{i.rollupId}</Link>
          <StageBadge stage={i.stage} />
          <GradePill grade={i.grade} />
          {i.changed && i.seen ? (
            <span className="rounded-[4px] border border-[var(--warn)]/50 px-1.5 py-0.5 text-[12.5px] text-[var(--warn)]">
              Changed: was {stageText(i.seen.stage)}, {i.seen.grade ?? "no grade"}; now {stageText(i.stage)}, {i.grade ?? "no grade"}
            </span>
          ) : (
            <span className="text-[12.5px] text-muted-foreground">No change since you started watching on {utc(i.since).replace(/ \d{1,2}:\d{2}.*$/, "")}</span>
          )}
        </li>
      ))}
    </ul>
    </>
  );
}
