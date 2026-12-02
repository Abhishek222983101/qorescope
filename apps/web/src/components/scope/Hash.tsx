"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { short } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A shortened hash or address in Plex Mono, with the full value on hover and a copy button. */
export function Hash({ value, head = 10, tail = 6, className }: { value: string; head?: number; tail?: number; className?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      toast.success("Copied");
      setTimeout(() => setDone(false), 1400);
    } catch {
      toast.error("Could not copy");
    }
  }
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-[12.5px]", className)}>
      <span title={value}>{short(value, head, tail)}</span>
      <button type="button" onClick={copy} aria-label={`Copy ${value}`} className="inline-flex size-5 items-center justify-center rounded-[4px] text-muted-foreground hover:bg-muted hover:text-foreground">
        {done ? <Check className="size-3" strokeWidth={2} /> : <Copy className="size-3" strokeWidth={1.75} />}
      </button>
    </span>
  );
}
