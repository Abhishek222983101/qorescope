/** Shows an original and a changed hex string line by line, with the changed digit boxed so the change is unmistakable. */
export function HexDiff({ label, before, after }: { label: string; before: string; after: string }) {
  const at = [...after].findIndex((c, i) => c !== before[i]);
  const row = (text: string, tone: "was" | "now") => (
    <p className="break-all font-mono text-[12.5px] leading-6">
      <span className="mr-2 inline-block w-8 text-muted-foreground">{tone}</span>
      {at < 0 ? text : (
        <>
          {text.slice(0, at)}
          <span className={tone === "now" ? "rounded-[3px] bg-[var(--risk-soft)] px-0.5 font-semibold text-[var(--risk)] outline outline-1 outline-[var(--risk)]" : "rounded-[3px] bg-muted px-0.5 font-semibold"}>{text.slice(at, at + 1)}</span>
          {text.slice(at + 1)}
        </>
      )}
    </p>
  );
  return (
    <div className="border-l-2 border-hairline-strong pl-3">
      <p className="mb-1.5 text-[12px] text-muted-foreground">{label}: one digit changed</p>
      {row(before, "was")}
      {row(after, "now")}
    </div>
  );
}
