"use client";

import { useTheme } from "next-themes";
import InkOrbitFeatures from "./ink-orbit-features";

/**
 * "What you get", drawn with the Ink Orbit bento (21st.dev). Props only; the component's insides are untouched.
 * `batchesPerDay` is real: batches submitted per day over the last 12 days (the last point is today so far).
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-02" → "2 Dec" (pure string work, so it is the same on server and client). */
const dayLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

export function ScopeFeatures({ batchesPerDay }: { batchesPerDay: { day: string; n: number }[] | null }) {
  const { resolvedTheme } = useTheme();
  const series = batchesPerDay && batchesPerDay.length >= 4 ? batchesPerDay : [];
  const values = series.length ? series.map((x) => x.n) : [0, 0, 0, 0];
  return (
    <InkOrbitFeatures
      key={resolvedTheme}
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      brand="Qorescope"
      tag="What you get"
      title={"Six checks on every receipt,\nsix risks on every rollup"}
      team={["Rollup · bergwacht-1", "Batch · state root", "Anchor · ML-DSA-87", "Challenge · fraud proven", "Withdrawal · paid on chain"]}
      reportLabel="RATING #"
      collaboration={{ title: "One chain, read once", description: "Batches, anchors, challenges and withdrawals are indexed every ten minutes, so the board never waits on the chain." }}
      reports={{ title: "A rating with its working", description: "Six risks, each green, yellow or red, each with the sentence and the source it came from." }}
      integrations={{
        title: "Four chain sources, read directly",
        description: "Rollup registry, batches, anchors and transaction search from QoreChain's own API, with no third party in between.",
        tools: ["Rollups", "Batches", "Anchors", "Txs"],
        idleLabel: "4 chain sources",
      }}
      insights={{
        title: "Liveness, day by day",
        description: "Batches submitted per day across all rollups over the last 12 days. The last point is today so far.",
        values,
        forecastFrom: values.length - 1,
        tailLabel: "TODAY SO FAR",
        pointLabel: (i: number, v: number) => `${series[i] ? dayLabel(series[i].day) : `day ${i + 1}`} · ${v.toLocaleString("en-US")} batches`,
      }}
      className="qs-ink"
      /* The component's light-mode muted text (#7b7b7b on #f4f4f4) is 3.9:1; this keeps it AA. */
      style={resolvedTheme === "dark" ? undefined : ({ "--ib-muted": "#585858" } as React.CSSProperties)}
    />
  );
}
