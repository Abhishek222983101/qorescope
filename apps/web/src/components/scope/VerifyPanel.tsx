"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, RotateCcw, ShieldAlert } from "lucide-react";
import type { VerifyOption } from "@qorescope/db";
import { HexDiff } from "./HexDiff";
import { Hash } from "./Hash";
import { ReceiptChecks } from "./ReceiptChecks";
import { VerdictComposer } from "./VerdictComposer";
import { VerdictStamp } from "./VerdictStamp";
import { tamperReceipt } from "@/lib/tamper";
import { utc } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Result {
  rollupId: string;
  batchIndex: number;
  receipt?: Record<string, unknown> | null;
  receiptHash: string | null;
  valid: boolean;
  checks: Record<string, boolean>;
  reason: string | null;
  checkedAt: number;
  cached?: boolean;
  durationMs: number;
}
interface Problem {
  slug: string;
  title: string;
  detail: string;
  retryAfter?: number;
}
type Source = "chain" | "paste";

const EXAMPLES: [string, number][] = [["bergwacht-1", 5], ["wicketgate-pay", 1]];

async function readProblem(res: Response): Promise<Problem> {
  try {
    const b = (await res.json()) as { type?: string; title?: string; detail?: string };
    return { slug: b.type?.split("/").pop() ?? "error", title: b.title ?? "Something went wrong", detail: b.detail ?? "", retryAfter: Number(res.headers.get("retry-after")) || undefined };
  } catch {
    return { slug: "error", title: "Something went wrong", detail: "Try again in a moment." };
  }
}

export function VerifyPanel({ options }: { options: VerifyOption[] }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const firstWithAnchor = options.find((o) => o.newestAnchored !== null)?.id ?? options[0]?.id ?? "";

  const wantedRollup = params.get("rollup");
  const wantedBatch = params.get("batch");
  const [tab, setTab] = useState<"chain" | "paste">("chain");
  const [rollup, setRollup] = useState(wantedRollup && byId.has(wantedRollup) ? wantedRollup : firstWithAnchor);
  const [batch, setBatch] = useState<string>(wantedBatch && /^\d+$/.test(wantedBatch) ? wantedBatch : "");
  const [batches, setBatches] = useState<number[]>([]);
  const [phase, setPhase] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [source, setSource] = useState<Source>("chain");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<Problem | null>(null);
  const [tampered, setTampered] = useState<{ result: Result | null; index: number; from: string; to: string; before: string; after: string; busy: boolean } | null>(null);
  const [pasted, setPasted] = useState("");
  const [runKey, setRunKey] = useState(0);
  const autoRan = useRef(false);

  /** The anchored batches of the chosen rollup, newest first. The URL's batch is kept even when it is older than the newest 100. */
  const initial = useRef({ rollup: wantedRollup, batch: wantedBatch });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/v1/rollups/${encodeURIComponent(rollup)}/batches?limit=100`);
        if (!res.ok) throw new Error(String(res.status));
        const page = (await res.json()) as { items: { batchIndex: number; status: string; anchored: boolean | null }[] };
        if (cancelled) return;
        const list = page.items.filter((b) => b.anchored && b.status !== "rejected").map((b) => b.batchIndex);
        const keep = initial.current.rollup === rollup ? initial.current.batch : null;
        const all = keep && /^\d+$/.test(keep) && !list.includes(Number(keep)) ? [Number(keep), ...list].sort((a, b) => b - a) : list;
        setBatches(all);
        setBatch((cur) => (cur && all.includes(Number(cur)) ? cur : String(all[0] ?? "")));
      } catch {
        if (!cancelled) setBatches([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rollup]);

  const run = useCallback(
    async (id: string, b: string, fresh = false) => {
      if (!id || !/^\d+$/.test(b)) return;
      setPhase("loading");
      setError(null);
      setTampered(null);
      setSource("chain");
      router.replace(`${path}?rollup=${encodeURIComponent(id)}&batch=${b}`, { scroll: false });
      try {
        const res = await fetch(`/api/v1/receipts/${encodeURIComponent(id)}/${b}${fresh ? "?fresh=1" : ""}`);
        if (!res.ok) {
          setError(await readProblem(res));
          setPhase("error");
          return;
        }
        setResult((await res.json()) as Result);
        setRunKey((k) => k + 1);
        setPhase("done");
      } catch {
        setError({ slug: "network", title: "Could not reach Qorescope", detail: "Check your connection and try again." });
        setPhase("error");
      }
    },
    [path, router],
  );

  // A link with ?rollup=&batch= checks straight away, so a judge lands on a finished result.
  useEffect(() => {
    if (autoRan.current || !wantedRollup || !wantedBatch || !/^\d+$/.test(wantedBatch) || !byId.has(wantedRollup)) return;
    autoRan.current = true;
    void run(wantedRollup, wantedBatch);
  }, [byId, run, wantedBatch, wantedRollup]);

  async function doTamper() {
    if (!result?.receipt || typeof result.receipt.stateRoot !== "string") return;
    const t = tamperReceipt(result.receipt as { stateRoot: string });
    const before = result.receipt.stateRoot as string;
    const after = t.receipt.stateRoot;
    setTampered({ result: null, index: t.index, from: t.from, to: t.to, before, after, busy: true });
    try {
      const res = await fetch("/api/v1/receipts/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ receipt: t.receipt }) });
      if (!res.ok) throw await readProblem(res);
      const r = (await res.json()) as Result;
      setTampered({ result: r, index: t.index, from: t.from, to: t.to, before, after, busy: false });
      setRunKey((k) => k + 1);
    } catch (e) {
      setTampered(null);
      setError(typeof e === "object" && e && "title" in e ? (e as Problem) : { slug: "network", title: "Could not reach Qorescope", detail: "Try again." });
      setPhase("error");
    }
  }

  async function verifyPasted() {
    setPhase("loading");
    setError(null);
    setTampered(null);
    setSource("paste");
    let body: unknown;
    try {
      body = JSON.parse(pasted);
    } catch {
      setError({ slug: "bad-json", title: "That is not valid JSON", detail: "Paste the receipt exactly as downloaded, starting with { and ending with }." });
      setPhase("error");
      return;
    }
    try {
      const res = await fetch("/api/v1/receipts/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ receipt: body }) });
      if (!res.ok) {
        setError(await readProblem(res));
        setPhase("error");
        return;
      }
      const r = (await res.json()) as Result;
      setResult({ ...r, receipt: body as Record<string, unknown> });
      setRunKey((k) => k + 1);
      setPhase("done");
    } catch {
      setError({ slug: "network", title: "Could not reach Qorescope", detail: "Check your connection and try again." });
      setPhase("error");
    }
  }

  function download() {
    if (!result?.receipt) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(result.receipt, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${result.rollupId}-${result.batchIndex}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const shown = tampered?.result ?? result;
  const passed = shown ? Object.values(shown.checks).filter(Boolean).length : 0;
  const waiting = phase === "loading" || tampered?.busy === true;
  const opt = byId.get(rollup);
  const tooLarge = error?.slug === "history-too-large";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-8">
      {/* ───────── controls ───────── */}
      <section aria-label="Choose what to verify" className="h-fit rounded-[10px] border border-hairline bg-surface p-5">
        <div role="tablist" aria-label="Source of the receipt" className="grid grid-cols-2 gap-1 rounded-[8px] bg-muted p-1 text-[13.5px]">
          {([["chain", "A batch on chain"], ["paste", "Paste a receipt"]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-9 rounded-[6px] transition-colors", tab === k ? "bg-surface font-medium shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>

        {tab === "chain" ? (
          <form
            className="mt-5 grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void run(rollup, batch);
            }}
          >
            <label className="grid gap-1.5 text-[13px] text-muted-foreground">
              Rollup
              <select value={rollup} onChange={(e) => { setRollup(e.target.value); setBatch(""); }} className="h-11 rounded-[8px] border border-hairline-strong bg-background px-3 text-[14.5px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)]">
                {options.map((o) => (
                  <option key={o.id} value={o.id} disabled={o.newestAnchored === null}>
                    {o.id}
                    {o.newestAnchored === null ? " (never anchored)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5 text-[13px] text-muted-foreground">
              Anchored batch
              <select value={batch} onChange={(e) => setBatch(e.target.value)} disabled={batches.length === 0} className="h-11 rounded-[8px] border border-hairline-strong bg-background px-3 font-mono text-[14px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)] disabled:opacity-60">
                {batches.length === 0 && <option value="">Loading batches…</option>}
                {batches.map((b, i) => (
                  <option key={b} value={b}>
                    Batch {b}
                    {i === 0 ? " (newest)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={!batch || waiting} className="inline-flex h-12 items-center justify-center rounded-[3px] bg-foreground px-5 text-[15px] font-medium text-background hover:opacity-90 disabled:opacity-60">
              {waiting && source === "chain" ? "Checking against the chain…" : "Check this batch"}
            </button>
            <div className="border-t border-hairline pt-4 text-[13px] text-muted-foreground">
              <p>Try a real one:</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {EXAMPLES.filter(([id]) => byId.has(id)).map(([id, n]) => (
                  <li key={id}>
                    <button type="button" onClick={() => { setRollup(id); setBatch(String(n)); void run(id, String(n)); }} className="inline-flex h-9 items-center rounded-[8px] border border-hairline-strong px-3 font-mono text-[12.5px] text-foreground hover:bg-muted">
                      {id} · batch {n}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </form>
        ) : (
          <form
            className="mt-5 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void verifyPasted();
            }}
          >
            <label className="grid gap-1.5 text-[13px] text-muted-foreground">
              Settlement receipt (JSON)
              <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={11} spellCheck={false} placeholder={'{ "version": 2, "chainId": "qorechain-diana", "rollupId": "…" }'} className="rounded-[8px] border border-hairline-strong bg-background p-3 font-mono text-[12px] leading-5 text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[var(--signal)]" />
            </label>
            <button type="submit" disabled={!pasted.trim() || waiting} className="inline-flex h-12 items-center justify-center rounded-[3px] bg-foreground px-5 text-[15px] font-medium text-background hover:opacity-90 disabled:opacity-60">
              {waiting && source === "paste" ? "Checking against the chain…" : "Verify this receipt"}
            </button>
            <p className="text-[12.5px] leading-5 text-muted-foreground">Every field is re-read from chain state, so a receipt that was edited, or came from another chain, cannot pass. Download one from a result to try it.</p>
          </form>
        )}
      </section>

      {/* ───────── result ───────── */}
      <section aria-label="Result" className="min-w-0">
        <div aria-live="polite" className="sr-only">
          {phase === "loading" ? "Checking against the chain" : shown ? `${shown.valid ? "Valid" : "Not valid"}: ${passed} of 6 checks pass` : ""}
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-[10px] border border-[var(--risk)]/40 bg-[var(--risk-soft)] p-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-[var(--risk)]">
              <ShieldAlert className="size-4" strokeWidth={2} aria-hidden /> {error.title}
            </p>
            {error.detail && <p className="mt-1.5 text-[14px] leading-6 text-foreground">{error.detail}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {tooLarge && opt?.newestAnchored != null && (
                <button type="button" onClick={() => { setBatch(String(opt.newestAnchored)); void run(rollup, String(opt.newestAnchored)); }} className="inline-flex h-10 items-center rounded-[8px] border border-hairline-strong bg-surface px-4 text-[14px] hover:bg-muted">
                  Check the newest anchored batch ({opt.newestAnchored})
                </button>
              )}
              {(error.slug === "upstream-unavailable" || error.slug === "network") && tab === "chain" && (
                <button type="button" onClick={() => void run(rollup, batch)} className="inline-flex h-10 items-center rounded-[8px] border border-hairline-strong bg-surface px-4 text-[14px] hover:bg-muted">
                  Try again
                </button>
              )}
            </div>
          </div>
        )}

        <div className="rounded-[10px] border border-hairline bg-surface p-5">
          {shown ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-[17px] font-medium">
                  {source === "paste" ? "Pasted receipt" : "Receipt"} · <span className="font-mono">{shown.rollupId}</span> · batch <span className="font-mono">{shown.batchIndex}</span>
                </h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {tampered?.result ? "Changed by you, checked against the chain just now" : `Checked ${utc(shown.checkedAt)}, ${shown.cached ? "from a result under 10 minutes old" : "live against the chain"} (${(shown.durationMs / 1000).toFixed(1)} s)`}
                </p>
              </div>
              <VerdictStamp key={`${runKey}-${tampered?.result ? "t" : "o"}`} valid={shown.valid} passed={passed} />
            </div>
          ) : (
            <div>
              <h2 className="text-[17px] font-medium">{phase === "loading" ? "Checking against the chain…" : "Six checks, all against live chain state"}</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">{phase === "loading" ? "Rebuilding the receipt and re-reading the anchor." : "Pick a batch on the left and press Check. Nothing here is taken on trust."}</p>
            </div>
          )}

          <div className="mt-5">
            <ReceiptChecks checks={shown?.checks ?? null} waiting={waiting} resultKey={`${runKey}-${tampered?.result ? "t" : "o"}`} />
          </div>

          {shown && !shown.valid && shown.reason && <p className="mt-3 border-l-2 border-hairline-strong pl-3 font-mono text-[12.5px] leading-5 text-muted-foreground">The verifier says: {shown.reason}</p>}

          {tampered?.result && (
            <div className="mt-5 grid gap-3">
              <HexDiff label="State root" before={tampered.before} after={tampered.after} />
              <p className="text-[13.5px] leading-6 text-muted-foreground">
                One hex digit of the anchored state root was changed. The chain no longer recognises the receipt, so it is <span className="font-medium text-foreground">not valid</span>: the checks above that turned red are the ones that depend on that digit.
              </p>
              <button type="button" onClick={() => { setTampered(null); setRunKey((k) => k + 1); }} className="inline-flex h-10 w-fit items-center gap-2 rounded-[8px] border border-hairline-strong px-4 text-[14px] hover:bg-muted">
                <RotateCcw className="size-4" strokeWidth={1.75} /> Restore the real receipt
              </button>
            </div>
          )}

          {shown && !tampered && result && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
              {result.receipt && source === "chain" && result.valid && (
                <button type="button" onClick={() => void doTamper()} disabled={waiting} className="inline-flex h-11 items-center rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90 disabled:opacity-60">
                  Change one digit
                </button>
              )}
              {source === "chain" && (
                <button type="button" onClick={() => void run(result.rollupId, String(result.batchIndex), true)} disabled={waiting} className="inline-flex h-11 items-center rounded-[3px] border border-hairline-strong px-4 text-[14.5px] hover:bg-muted disabled:opacity-60">
                  Check again
                </button>
              )}
              {result.receipt && (
                <button type="button" onClick={download} className="inline-flex h-11 items-center gap-2 rounded-[3px] border border-hairline-strong px-4 text-[14.5px] hover:bg-muted">
                  <Download className="size-4" strokeWidth={1.75} /> Download receipt
                </button>
              )}
              <Link href={`/rollups/${result.rollupId}`} className="ml-auto text-[14px] underline decoration-hairline-strong underline-offset-4 hover:text-muted-foreground">
                Open {result.rollupId}
              </Link>
            </div>
          )}

          {shown && result && !tampered && result.receipt && (
            <dl className="mt-4 grid gap-x-6 gap-y-2 border-t border-hairline pt-4 text-[13px] sm:grid-cols-2">
              {result.receiptHash && (
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Receipt hash (SHAKE-256)</dt>
                  <dd><Hash value={`0x${result.receiptHash}`} head={18} tail={10} /></dd>
                </div>
              )}
              {([["Anchored state root", result.receipt.stateRoot], ["Layer height", result.receipt.layerHeight], ["Main chain height", result.receipt.mainChainHeight], ["Anchored at", typeof result.receipt.anchoredAt === "number" ? utc(result.receipt.anchoredAt) : null]] as [string, unknown][]).map(([k, v]) =>
                v === null || v === undefined ? null : (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-all font-mono text-[12.5px]">{typeof v === "string" && v.length > 24 ? <Hash value={v} head={12} tail={8} /> : String(v)}</dd>
                  </div>
                ),
              )}
            </dl>
          )}
        </div>

        {result && source === "chain" && !tampered && phase === "done" && <VerdictComposer key={`${result.rollupId}-${result.batchIndex}`} rollupId={result.rollupId} batch={result.batchIndex} receiptValid={result.valid} />}
      </section>
    </div>
  );
}
