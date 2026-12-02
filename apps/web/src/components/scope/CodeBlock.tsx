"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

/** A code or command block with a copy button. Plex Mono, hairline border, no syntax colours. */
export function CodeBlock({ code, label, className }: { code: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      toast.success("Copied");
      setTimeout(() => setDone(false), 1600);
    } catch {
      toast.error("Could not copy. Select the text instead.");
    }
  }
  return (
    <div className={`overflow-hidden rounded-[8px] border border-hairline bg-surface ${className ?? ""}`}>
      <div className="flex items-center justify-between border-b border-hairline px-3 py-1.5 font-mono text-[12px] text-muted-foreground">
        <span>{label ?? "shell"}</span>
        <button type="button" onClick={copy} className="inline-flex h-7 items-center gap-1.5 rounded-[5px] px-2 hover:bg-muted hover:text-foreground" aria-label="Copy to clipboard">
          {done ? <Check className="size-3.5" strokeWidth={2} /> : <Copy className="size-3.5" strokeWidth={1.75} />}
          {done ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${label ?? "shell"} snippet`} className="overflow-x-auto p-4 font-mono text-[13px] leading-6 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--signal)]"><code>{code}</code></pre>
    </div>
  );
}
