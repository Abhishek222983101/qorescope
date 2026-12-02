"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { AnimatedGridPattern } from "@/components/ui/animated-grid-pattern";

export function FinalCta() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-hairline bg-surface px-6 py-16 text-center md:px-16 md:py-24">
      <AnimatedGridPattern
        numSquares={28}
        maxOpacity={0.12}
        duration={3}
        width={44}
        height={44}
        className="pointer-events-none absolute inset-0 size-full fill-[var(--good)]/30 stroke-[var(--hairline-strong)] [mask-image:radial-gradient(520px_circle_at_center,white,transparent)]"
      />
      <div className="relative">
        <h2 className="font-display mx-auto max-w-[20ch] text-[36px] leading-[1.04] text-balance md:text-[64px]">See which rollups you can trust.</h2>
        <p className="mx-auto mt-4 max-w-[44ch] text-[16px] leading-7 text-muted-foreground">Open the board, verify a receipt in one click, and check every number against the chain.</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/rollups" className="inline-flex h-12 items-center gap-2 rounded-[3px] bg-foreground px-6 text-[15px] font-medium text-background transition-opacity hover:opacity-90">
            Open the board <ArrowRight className="size-4" />
          </Link>
          <Link href="/verify" className="inline-flex h-12 items-center rounded-[3px] border border-hairline-strong bg-surface px-6 text-[15px] hover:bg-muted">
            Verify a receipt
          </Link>
        </div>
        <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
          {["No wallet needed", "Every number links to its source", "A heuristic, not an audit"].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5">
              <Check className="size-3.5 text-[var(--good)]" strokeWidth={2.25} /> {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
