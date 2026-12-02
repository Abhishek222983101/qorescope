import { cn } from "@/lib/utils";

export function stageLabel(stage: string): string {
  return stage === "review" ? "Under review" : `Stage ${stage}`;
}

/** Text with a hairline border; never relies on colour. */
export function StageBadge({ stage, className }: { stage: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-[6px] border border-hairline-strong px-2 text-[12px] font-medium whitespace-nowrap", stage === "review" && "text-muted-foreground", className)}>
      {stageLabel(stage)}
    </span>
  );
}

const BAND: Record<string, string> = {
  A: "text-[var(--good)] border-[var(--good)]/40 bg-[var(--good-soft)]",
  B: "text-[var(--good)] border-[var(--good)]/30",
  C: "text-[var(--warn)] border-[var(--warn)]/40 bg-[var(--warn-soft)]",
  D: "text-[var(--risk)] border-[var(--risk)]/30",
  E: "text-[var(--risk)] border-[var(--risk)]/40 bg-[var(--risk-soft)]",
};

/** A to E in Plex Mono, always with the letter so colour is never the only signal. "—" when under review. */
export function GradePill({ grade, className }: { grade: string | null; className?: string }) {
  return (
    <span
      className={cn("inline-flex size-6 items-center justify-center rounded-[6px] border font-mono text-[12px] font-medium", grade ? BAND[grade] : "border-hairline text-muted-foreground", className)}
      aria-label={grade ? `Grade ${grade}` : "No grade yet"}
    >
      {grade ?? "—"}
    </span>
  );
}
