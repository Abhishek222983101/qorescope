"use client";

import { Check, Loader2, X } from "lucide-react";
import { CHECKS } from "@/lib/receipt-checks";
import { cn } from "@/lib/utils";



type Row = "pending" | "pass" | "fail";

/**
 * The six checks. While waiting they show a spinner; once the result is in each row's mark appears 120 ms after the one
 * before (a CSS animation, restarted by a new `resultKey`) so the eye can follow them. Each mark is a real boolean from the
 * verifier, present in the page immediately. Reduced motion: no animation.
 */
export function ReceiptChecks({ checks, waiting, resultKey }: { checks: Record<string, boolean> | null; waiting: boolean; resultKey: string }) {
  return (
    <ol key={resultKey} className="grid gap-0 divide-y divide-hairline border-y border-hairline" aria-label="The six receipt checks">
      {CHECKS.map((c, i) => {
        const state: Row = checks ? (checks[c.key] ? "pass" : "fail") : "pending";
        return (
          <li key={c.key} className="grid grid-cols-[28px_1fr] items-start gap-3 py-3">
            <span
              style={checks ? ({ "--d": `${i * 120}ms` } as React.CSSProperties) : undefined}
              className={cn(
                "mt-0.5 flex size-6 items-center justify-center rounded-full border",
                checks && "check-in",
                state === "pass" && "border-[var(--good)] bg-[var(--good-soft)] text-[var(--good)]",
                state === "fail" && "border-[var(--risk)] bg-[var(--risk-soft)] text-[var(--risk)]",
                state === "pending" && "border-hairline-strong text-muted-foreground",
              )}
            >
              {state === "pass" && <Check className="size-3.5" strokeWidth={2.5} aria-label="passed" />}
              {state === "fail" && <X className="size-3.5" strokeWidth={2.5} aria-label="failed" />}
              {state === "pending" &&
                (waiting ? (
                  <Loader2 className="size-3.5 animate-spin motion-reduce:animate-none" aria-label="checking" />
                ) : (
                  <>
                    <span className="size-1.5 rounded-full bg-hairline-strong" aria-hidden />
                    <span className="sr-only">not checked yet</span>
                  </>
                ))}
            </span>
            <span>
              <span className={cn("block text-[14.5px] font-medium", state === "fail" && "text-[var(--risk)]")}>{c.name}</span>
              <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">{c.means}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
