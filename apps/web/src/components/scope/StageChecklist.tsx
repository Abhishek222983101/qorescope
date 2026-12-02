import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "review", name: "Under review", text: "Nothing to judge yet." },
  { id: "0", name: "Stage 0", text: "Has settled at least one batch." },
  { id: "1", name: "Stage 1", text: "Fraud proofs proven in practice, anchored, exits work, outside watchers active." },
  { id: "2", name: "Stage 2", text: "All six risks green, withdrawals paid, no recent upheld fraud." },
];

/** Where the rollup is on the four stages, and in plain sentences what it needs to reach the next one. */
export function StageChecklist({ stage, missing }: { stage: string; missing: string[] }) {
  const at = Math.max(0, STEPS.findIndex((s) => s.id === stage));
  const next = STEPS[at + 1];
  return (
    <div>
      <ol className="grid gap-2 md:grid-cols-4">
        {STEPS.map((s, i) => {
          const done = i < at;
          const here = i === at;
          return (
            <li key={s.id} aria-current={here ? "step" : undefined} className={cn("rounded-[10px] border p-4", here ? "border-foreground bg-surface" : "border-hairline bg-surface/50")}>
              <p className="flex items-center gap-2 font-mono text-[13px]">
                {done ? <Check className="size-3.5 text-[var(--good)]" strokeWidth={2.25} aria-label="passed" /> : <span className={cn("size-2 rounded-full", here ? "bg-foreground" : "bg-hairline-strong")} aria-hidden />}
                {s.name}
                {here && <span className="ml-auto text-[11px] text-muted-foreground">current</span>}
              </p>
              <p className={cn("mt-2 text-[13px] leading-5", here ? "text-foreground" : "text-muted-foreground")}>{s.text}</p>
            </li>
          );
        })}
      </ol>
      {next ? (
        <div className="mt-5 rounded-[10px] border border-hairline bg-surface p-5">
          <p className="text-[14px] font-medium">What it needs for {next.name}</p>
          {missing.length > 0 ? (
            <ul className="mt-2 grid gap-1.5 text-[14px] leading-6 text-muted-foreground">
              {missing.map((m) => (
                <li key={m} className="flex gap-2.5">
                  <span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-hairline-strong" aria-hidden />
                  {m}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14px] text-muted-foreground">Nothing further is listed by method m1.</p>
          )}
        </div>
      ) : (
        <p className="mt-5 text-[14px] text-muted-foreground">This is the highest stage method m1 awards.</p>
      )}
    </div>
  );
}
