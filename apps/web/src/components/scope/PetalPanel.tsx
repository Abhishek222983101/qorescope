import { Check, Minus, TriangleAlert, X } from "lucide-react";
import type { PetalDetail } from "@qorescope/db";
import { PETALS } from "./Rosette";
import { EvidenceTag } from "./EvidenceTag";
import { SourceLink } from "./SourceLink";
import { REST_BASE } from "@/lib/format";
import { cn } from "@/lib/utils";

const LEVEL = {
  green: { word: "Green", icon: Check, cls: "text-[var(--petal-green)]" },
  yellow: { word: "Yellow", icon: TriangleAlert, cls: "text-[var(--petal-yellow)]" },
  red: { word: "Red", icon: X, cls: "text-[var(--petal-red)]" },
  none: { word: "Not rated", icon: Minus, cls: "text-muted-foreground" },
} as const;

/** One risk: its colour in words and an icon, the reason in a sentence, and every input with its source. */
export function PetalPanel({ petal, creator }: { petal: PetalDetail; creator: string }) {
  const name = PETALS.find((p) => p.id === petal.id)?.name ?? petal.id;
  const L = LEVEL[petal.level];
  const Icon = L.icon;
  const href = (src?: string) => (src ? (src.startsWith("http") ? src : `${REST_BASE}${src.replace("<creator>", creator)}`) : undefined);
  return (
    <article className="flex flex-col rounded-[10px] border border-hairline bg-surface p-5" aria-labelledby={`petal-${petal.id}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 id={`petal-${petal.id}`} className="text-[16px] font-medium tracking-[-0.01em]">
          {name}
        </h3>
        <span className={cn("inline-flex items-center gap-1.5 text-[13px] font-medium", L.cls)}>
          <Icon className="size-4" strokeWidth={2} aria-hidden /> {L.word}
        </span>
      </div>
      <p className="mt-2 text-[14px] leading-6 text-muted-foreground">{petal.reason}</p>
      <details className="group mt-4 border-t border-hairline pt-3">
        <summary className="cursor-pointer list-none text-[13px] text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
          <span className="underline decoration-hairline-strong underline-offset-4">What this is based on ({petal.inputs.length})</span>
        </summary>
        <ul className="mt-3 grid gap-2.5">
          {petal.inputs.map((i) => {
            const h = href(i.source);
            return (
              <li key={i.label} className="grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 text-[13px]">
                <span className="text-muted-foreground">{i.label}</span>
                <span className="flex items-center gap-2 justify-self-end">
                  <EvidenceTag kind={i.evidence} />
                </span>
                <span className="col-span-2 flex flex-wrap items-center gap-x-3 font-mono text-[12.5px]">
                  <span className="break-all">{i.value}</span>
                  {h ? <SourceLink href={h} /> : <SourceLink href="/method" label="method" />}
                </span>
              </li>
            );
          })}
        </ul>
        {petal.notes.length > 0 && (
          <ul className="mt-3 grid gap-1 border-t border-hairline pt-3 text-[12.5px] leading-5 text-muted-foreground">
            {petal.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
      </details>
    </article>
  );
}
