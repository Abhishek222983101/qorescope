"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import type { BoardRow } from "@qorescope/db";
import { GradePill, StageBadge, stageLabel } from "./badges";
import { StarButton } from "./StarButton";
import { Rosette } from "./Rosette";
import { formatQor, nf, span, utc } from "@/lib/format";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";

type SortKey = "stage" | "id" | "tvs" | "batches" | "anchored" | "last" | "frauds" | "exits";
const STAGE_ORDER: Record<string, number> = { "2": 3, "1": 2, "0": 1, review: 0 };
const FILTERS = [
  { key: "all", label: "All" },
  { key: "2", label: "Stage 2" },
  { key: "1", label: "Stage 1" },
  { key: "0", label: "Stage 0" },
  { key: "review", label: "Under review" },
] as const;

function share(r: BoardRow): number {
  return r.windowBatches > 0 ? r.anchoredRecent / r.windowBatches : -1;
}

function sortValue(r: BoardRow, k: SortKey): number | string {
  switch (k) {
    case "stage": return STAGE_ORDER[r.stage]! * 100 + r.score;
    case "id": return r.id;
    case "tvs": return Number(BigInt(r.tvsUqor) / 1000n);
    case "batches": return r.batches;
    case "anchored": return share(r);
    case "last": return r.lastBatchAt ?? -1;
    case "frauds": return r.upheld;
    case "exits": return r.withdrawalsPaid;
  }
}

export function RollupTable({ rows }: { rows: BoardRow[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [type, setType] = useState<"all" | "optimistic" | "zk">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "stage", dir: "desc" });
  const now = useNow();

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.stage] = (c[r.stage] ?? 0) + 1;
    return c;
  }, [rows]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => (filter === "all" || r.stage === filter) && (type === "all" || r.settlement === type) && (!needle || r.id.includes(needle)));
    const dir = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const x = sortValue(a, sort.key);
      const y = sortValue(b, sort.key);
      const c = typeof x === "string" ? x.localeCompare(String(y)) : (x as number) - (y as number);
      return c !== 0 ? c * dir : a.id.localeCompare(b.id);
    });
  }, [rows, filter, type, q, sort]);

  const lastBatch = (t: number | null) => (t === null ? "never" : now === 0 ? utc(t) : `${span(Math.max(0, now - t))} ago`);
  const reset = () => { setFilter("all"); setType("all"); setQ(""); };
  const head = (key: SortKey, label: string, right = false) => {
    const active = sort.key === key;
    const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
    return (
      <th scope="col" aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("whitespace-nowrap px-3 py-2.5 font-medium", right && "text-right")}>
        <button
          type="button"
          onClick={() => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "id" ? "asc" : "desc" }))}
          className={cn("inline-flex items-center gap-1 rounded-[4px] py-1 hover:text-foreground", active && "text-foreground")}
        >
          {label}
          <Icon className="size-3" strokeWidth={1.75} aria-hidden />
        </button>
      </th>
    );
  };

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Filter by stage" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.key)}
                className={cn("inline-flex h-9 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] transition-colors", on ? "border-foreground bg-foreground text-background" : "border-hairline-strong bg-surface text-muted-foreground hover:text-foreground")}
              >
                {f.label}
                <span className={cn("font-mono text-[12px]", on ? "text-background/70" : "text-muted-foreground")}>{counts[f.key] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <label className="relative block">
            <span className="sr-only">Search rollups by name</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search rollups"
              className="h-9 w-full rounded-[8px] border border-hairline-strong bg-surface pl-9 pr-3 text-[14px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[var(--signal)] md:w-[220px]"
            />
          </label>
          <label>
            <span className="sr-only">Filter by type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className="h-9 rounded-[8px] border border-hairline-strong bg-surface px-2.5 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal)]"
            >
              <option value="all">All types</option>
              <option value="optimistic">Optimistic</option>
              <option value="zk">Zero-knowledge</option>
            </select>
          </label>
        </div>
      </div>

      <p className="mt-3 text-[13px] text-muted-foreground" aria-live="polite">
        Showing {shown.length} of {rows.length} rollups
      </p>

      {shown.length === 0 ? (
        <div className="mt-4 rounded-[10px] border border-hairline bg-surface px-6 py-12 text-center">
          <p className="text-[15px] font-medium">No rollup matches these filters.</p>
          <button type="button" onClick={reset} className="mt-3 inline-flex h-10 items-center rounded-[8px] border border-hairline-strong px-4 text-[14px] hover:bg-muted">
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop */}
          <div className="mt-3 hidden overflow-x-auto rounded-[10px] border border-hairline bg-surface md:block" tabIndex={0} role="region" aria-label="Rollups table">
            <table className="w-full min-w-[980px] text-left text-[14px]">
              <caption className="sr-only">Every rollup on QoreChain testnet with its stage, grade and live measurements</caption>
              <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
                <tr>
                  {head("id", "Rollup")}
                  {head("stage", "Stage")}
                  <th scope="col" className="whitespace-nowrap px-3 py-2.5 font-medium">Grade</th>
                  {head("tvs", "TVS (QOR)", true)}
                  {head("batches", "Batches", true)}
                  {head("anchored", "Anchored", true)}
                  {head("last", "Last batch", true)}
                  {head("frauds", "Frauds caught", true)}
                  {head("exits", "Exits paid", true)}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {shown.map((r) => (
                  <tr key={r.id} className="relative hover:bg-muted/40">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                      <StarButton rollupId={r.id} />
                      <Link href={`/rollups/${r.id}`} className="flex items-center gap-3 after:absolute after:inset-0 after:content-['']">
                        <Rosette levels={r.levels} size={24} />
                        <span className="font-mono text-[13px] font-medium">{r.id}</span>
                        {r.status !== "active" && <span className="rounded-[4px] border border-hairline-strong px-1.5 text-[11px] text-muted-foreground">{r.status}</span>}
                        {r.settlement === "zk" && <span className="rounded-[4px] border border-hairline-strong px-1.5 text-[11px] text-muted-foreground">zk</span>}
                      </Link>
                      </div>
                    </td>
                    <td className="px-3 py-2.5"><StageBadge stage={r.stage} /></td>
                    <td className="px-3 py-2.5"><GradePill grade={r.grade} /></td>
                    <td className="px-3 py-2.5 text-right font-mono text-[13px] tabular-nums">{formatQor(r.tvsUqor)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[13px] tabular-nums">{nf.format(r.batches)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[13px] tabular-nums">
                      {r.windowBatches > 0 ? `${r.anchoredRecent}/${r.windowBatches}` : "none"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right text-[13px] text-muted-foreground">{lastBatch(r.lastBatchAt)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[13px] tabular-nums">{r.upheld}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-[13px] tabular-nums">{nf.format(r.withdrawalsPaid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones */}
          <ul className="mt-3 grid gap-3 md:hidden">
            {shown.map((r) => (
              <li key={r.id} className="relative rounded-[10px] border border-hairline bg-surface p-4">
                <StarButton rollupId={r.id} className="absolute right-2 top-2" />
                <div className="flex items-center gap-3">
                  <Rosette levels={r.levels} stage={r.stage} size={56} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/rollups/${r.id}`} className="block truncate font-mono text-[15px] font-medium after:absolute after:inset-0 after:content-['']">
                      {r.id}
                    </Link>
                    <div className="mt-1.5 flex items-center gap-2">
                      <StageBadge stage={r.stage} />
                      <GradePill grade={r.grade} />
                      {r.status !== "active" && <span className="text-[12px] text-muted-foreground">{r.status}</span>}
                    </div>
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 border-t border-hairline pt-3 text-[12px]">
                  {[
                    ["TVS", `${formatQor(r.tvsUqor)} QOR`],
                    ["Batches", nf.format(r.batches)],
                    ["Anchored", r.windowBatches > 0 ? `${r.anchoredRecent}/${r.windowBatches}` : "none"],
                    ["Last batch", lastBatch(r.lastBatchAt)],
                    ["Frauds caught", String(r.upheld)],
                    ["Exits paid", nf.format(r.withdrawalsPaid)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="mt-0.5 font-mono text-[12.5px]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-4 text-[12.5px] leading-5 text-muted-foreground">
        {stageLabel("0")} is the baseline for any rollup that has settled batches. Stages and grades come from published rule set m1: a heuristic, not an audit.
      </p>
    </div>
  );
}
