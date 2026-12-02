"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** The live badge for a rollup, with copy buttons for Markdown and HTML. The origin is read in the browser so it is right on any deploy. */
export function BadgeSnippet({ id, origin }: { id: string; origin: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const img = `${origin}/api/badge/${id}`;
  const page = `${origin}/rollups/${id}`;
  const snippets = [
    { key: "Markdown", text: `[![Qorescope: ${id}](${img})](${page})` },
    { key: "HTML", text: `<a href="${page}"><img src="${img}" alt="Qorescope rating for ${id}" height="20"></a>` },
  ];
  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800);
    } catch {
      /* clipboard blocked: the text is selectable */
    }
  }
  return (
    <div className="rounded-[10px] border border-hairline bg-surface p-4">
      <div className="flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/badge/${id}`} alt={`Qorescope rating badge for ${id}`} height={20} className="h-5" />
        <span className="text-[13px] text-muted-foreground">Updates itself when the rating changes.</span>
      </div>
      <div className="mt-4 grid gap-3">
        {snippets.map((s) => (
          <div key={s.key}>
            <div className="flex items-center justify-between">
              <p className="text-[12px] text-muted-foreground">{s.key}</p>
              <button type="button" onClick={() => void copy(s.key, s.text)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline-strong px-2.5 text-[12.5px] hover:bg-muted">
                {copied === s.key ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />} {copied === s.key ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="mt-1 overflow-x-auto border-l-2 border-hairline-strong pl-3 font-mono text-[12px] leading-5" tabIndex={0}>{s.text}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
