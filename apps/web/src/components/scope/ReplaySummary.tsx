import { Check, Minus, X } from "lucide-react";
import { SourceLink } from "./SourceLink";
import { TimeAgo } from "./TimeAgo";

interface Summary {
  match: number;
  diff: number;
  unavailable: number;
  notAttempted: number;
  checkedAt: number | null;
}

/** What the replay found for one rollup, in a sentence a person can use, with the API link that shows every batch. */
export function ReplaySummary({ summary, id, unavailable }: { summary: Summary | null; id: string; unavailable: boolean }) {
  if (unavailable || !summary) return <p className="rounded-[10px] border border-hairline bg-surface px-5 py-6 text-[14px] text-muted-foreground">Re-execution results are briefly unavailable. Reload in a moment.</p>;
  const total = summary.match + summary.diff + summary.unavailable + summary.notAttempted;
  const tried = summary.match + summary.diff;
  let headline: string;
  let tone: "good" | "risk" | "muted";
  if (summary.diff > 0) {
    headline = `${summary.diff} of ${total} batches re-execute to different roots than the chain recorded.`;
    tone = "risk";
  } else if (summary.match > 0 && summary.match === total) {
    headline = `All ${total} batches re-execute to exactly the roots the chain recorded.`;
    tone = "good";
  } else if (summary.match > 0 && summary.unavailable === 0) {
    headline = `${summary.match} of ${total} batches re-execute to the recorded roots; the newest ${summary.notAttempted === 1 ? "one has" : `${summary.notAttempted} have`} not been run yet.`;
    tone = "good";
  } else if (summary.match > 0) {
    headline = `${summary.match} of ${total} batches re-execute to the recorded roots; ${summary.unavailable} could not be replayed${summary.notAttempted > 0 ? ` and ${summary.notAttempted} have not been run yet` : ""}.`;
    tone = "good";
  } else if (summary.unavailable > 0) {
    headline = "This rollup cannot be replayed from chain data any more.";
    tone = "muted";
  } else {
    headline = "This rollup has not been re-executed yet.";
    tone = "muted";
  }
  const Icon = tone === "good" ? Check : tone === "risk" ? X : Minus;
  return (
    <div className="rounded-[10px] border border-hairline bg-surface p-5">
      <p className={`flex items-start gap-2 text-[16px] font-medium ${tone === "good" ? "text-[var(--good)]" : tone === "risk" ? "text-[var(--risk)]" : "text-foreground"}`}>
        <Icon className="mt-1 size-4 shrink-0" strokeWidth={2.25} aria-hidden /> {headline}
      </p>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[13px]">
        {[["Match", summary.match], ["Differ", summary.diff], ["Could not replay", summary.unavailable], ["Not yet run", summary.notAttempted]].map(([k, v]) => (
          <div key={k as string}>
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-mono text-[18px] tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {summary.unavailable > 0 && <p className="mt-4 max-w-[70ch] text-[13px] leading-6 text-muted-foreground">The chain keeps a batch&apos;s posted data for about ten days and a replay must start from the first batch, so older rollups cannot be replayed from the chain alone. The table below says why for each batch.</p>}
      <p className="mt-4 text-[13px] text-muted-foreground">
        {tried > 0 && summary.checkedAt ? <>Last run <TimeAgo epoch={summary.checkedAt} />. </> : null}
        <SourceLink href={`/api/v1/rollups/${id}/replay`} label="every batch as JSON" /> · <SourceLink href="https://github.com/Abhishek222983101/qorescope/blob/main/apps/worker/src/replay.ts" label="how the replay works" />
      </p>
    </div>
  );
}
