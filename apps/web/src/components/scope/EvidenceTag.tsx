import { cn } from "@/lib/utils";

export type Evidence = "VERIFIED" | "CHAIN" | "DERIVED" | "HEURISTIC";

const MEANING: Record<Evidence, string> = {
  VERIFIED: "Re-checked cryptographically from chain state just now.",
  CHAIN: "Read directly from chain state.",
  DERIVED: "Our arithmetic over chain data.",
  HEURISTIC: "A judgement made by the published method.",
};

/** Small bordered tag. The word carries the meaning; colour only reinforces it. */
export function EvidenceTag({ kind, className }: { kind: Evidence; className?: string }) {
  return (
    <span
      title={MEANING[kind]}
      className={cn(
        "inline-flex h-[18px] items-center rounded-[4px] border px-1.5 font-mono text-[10.5px] font-medium leading-none tracking-[0.02em] whitespace-nowrap",
        kind === "VERIFIED" && "border-[var(--good)]/40 text-[var(--good)]",
        kind === "HEURISTIC" && "border-[var(--warn)]/40 text-[var(--warn)]",
        (kind === "CHAIN" || kind === "DERIVED") && "border-hairline-strong text-muted-foreground",
        className,
      )}
    >
      {kind}
    </span>
  );
}
