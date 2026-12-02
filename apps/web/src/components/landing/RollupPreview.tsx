import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GradePill, StageBadge } from "@/components/scope/badges";
import { Rosette, type Level, type PetalId } from "@/components/scope/Rosette";
import type { PreviewRollup } from "@/lib/data";

/** One real rollup, shown the way the board shows it: rosette, stage, grade and three sourced facts. */
export function RollupPreview({ r, caption }: { r: PreviewRollup; caption: string }) {
  return (
    <Link href={`/rollups/${r.id}`} className="group flex flex-col rounded-md border border-hairline bg-surface p-6 transition-colors hover:border-hairline-strong">
      <p className="font-mono text-[12px] text-muted-foreground">{caption}</p>
      <div className="mt-4 flex items-center gap-5">
        <Rosette levels={r.levels as Record<PetalId, Level>} stage={r.stage} size={96} />
        <div className="min-w-0">
          <p className="truncate font-mono text-[18px] font-medium">{r.id}</p>
          <div className="mt-2 flex items-center gap-2">
            <StageBadge stage={r.stage} />
            <GradePill grade={r.grade} />
            <span className="font-mono text-[12px] text-muted-foreground">{r.score}/12</span>
          </div>
        </div>
      </div>
      <ul className="mt-5 grid gap-2 border-t border-hairline pt-4 text-[14px] leading-5 text-muted-foreground">
        {r.facts.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <span className="mt-5 inline-flex items-center gap-1.5 text-[14px]">
        Open the rollup page <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.75} />
      </span>
    </Link>
  );
}
