"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSession } from "./SessionProvider";

/** Watch / unwatch a rollup. Signed out, the first press asks QoreX to sign in, then watches. */
export function StarButton({ rollupId, className, withLabel = false }: { rollupId: string; className?: string; withLabel?: boolean }) {
  const s = useSession();
  const on = s.watching.has(rollupId);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Stop watching ${rollupId}` : `Watch ${rollupId}`}
      title={on ? "Watching. Click to stop." : s.address ? "Watch this rollup" : "Sign in with QoreX to watch this rollup"}
      disabled={s.busy}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void s.toggle(rollupId);
      }}
      className={cn("relative z-10 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-60", withLabel ? "h-9 border border-hairline-strong px-3 text-[13.5px]" : "size-8", on && "text-[var(--warn)]", className)}
    >
      <Star className="size-4" strokeWidth={1.75} fill={on ? "currentColor" : "none"} aria-hidden />
      {withLabel && (on ? "Watching" : "Watch")}
    </button>
  );
}
