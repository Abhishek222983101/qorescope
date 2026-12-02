import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Check, TriangleAlert } from "lucide-react";
import { BatchTable } from "@/components/scope/BatchTable";
import { GradePill, StageBadge } from "@/components/scope/badges";
import { Hash } from "@/components/scope/Hash";
import { StarButton } from "@/components/scope/StarButton";
import { ReplaySummary } from "@/components/scope/ReplaySummary";
import { BadgeSnippet } from "@/components/scope/BadgeSnippet";
import { IncidentList } from "@/components/scope/IncidentList";
import { LivenessChart } from "@/components/scope/LivenessChart";
import { PetalPanel } from "@/components/scope/PetalPanel";
import { Rosette, PETALS, type Level, type PetalId } from "@/components/scope/Rosette";
import { SourceLink } from "@/components/scope/SourceLink";
import { StageChecklist } from "@/components/scope/StageChecklist";
import { TimeAgo } from "@/components/scope/TimeAgo";
import { getBatches, getIncidents, getReplay, getLiveness, getRollup } from "@/lib/data";
import { formatQor, nf, REST_BASE, utc } from "@/lib/format";
import { ROLLUP_ID } from "@/lib/ids";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: ROLLUP_ID.test(id) ? id : "Rollup", description: `Stage, six-part risk rating, batches, anchors and fraud record for the QoreChain rollup ${id}.` };
}

const SECTIONS = [
  ["risks", "Risks"],
  ["stage", "Stage"],
  ["liveness", "Liveness"],
  ["incidents", "Fraud record"],
  ["badge", "Badge"],
  ["replay", "Re-execution"],
  ["batches", "Batches"],
  ["config", "Configuration"],
] as const;

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-hairline pt-10">
      <h2 className="text-[22px] font-medium tracking-[-0.01em]">{title}</h2>
      {intro && <p className="mt-1.5 max-w-[64ch] text-[14.5px] leading-6 text-muted-foreground">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

async function Detail({ id }: { id: string }) {
  if (!ROLLUP_ID.test(id)) notFound();
  const d = await getRollup(id);
  if (!d) notFound();
  const [first, incidents, liveness, replay] = await Promise.all([getBatches(id, null, 25), getIncidents(id, 100), getLiveness(id), getReplay(id)]);
  const levels = Object.fromEntries(Object.entries(d.petals).map(([k, p]) => [k, p.level])) as Record<PetalId, Level>;
  const risk = d.track.fundsAtRisk ?? [];
  const src = (p: string) => `${REST_BASE}${p}`;
  const facts: { k: string; v: React.ReactNode; sub?: string; href: string }[] = [
    { k: "Total value secured", v: `${formatQor(d.depositPool)} QOR`, href: src(`/qorechain/rdk/v1/rollup/${id}`) },
    { k: "Batches posted", v: nf.format(d.track.batches), href: src(`/qorechain/rdk/v1/batches/${id}`) },
    { k: "Last batch", v: <TimeAgo epoch={d.lastBatchAt} />, href: src(`/qorechain/rdk/v1/batches/${id}`) },
    { k: "Anchored (newest 50)", v: d.track.windowBatches > 0 ? `${d.track.anchoredRecent} of ${d.track.windowBatches}` : "none", href: src(`/qorechain/multilayer/v1/anchor/${d.layerId}`) },
    { k: "Frauds caught", v: String(d.track.upheld), sub: `${d.track.independent} by outside watchers`, href: `/api/v1/incidents?rollup=${id}` },
    { k: "Exits paid on chain", v: nf.format(d.track.withdrawalsPaid), href: `/api/v1/rollups/${id}` },
  ];
  const config: [string, React.ReactNode][] = [
    ["Creator", <Hash key="c" value={d.creator} head={14} tail={6} />],
    ["Creator key", d.creatorPqc.registered === null ? "not checked" : d.creatorPqc.registered ? `registered${d.creatorPqc.proven ? ", possession proven" : ", possession not proven"}` : "not registered"],
    ["Disclosure key (KEM)", d.creatorPqc.kem ? "registered" : "none"],
    ["Settlement", d.settlement],
    ["Proof system", d.proofSystem ?? "none"],
    ["Execution VM", d.executionVm ?? "unknown"],
    ["Sequencing", d.sequencing ?? "unknown"],
    ["Data availability", `${d.da ?? "unknown"}${d.privacy ? `, ${d.privacy}` : ""}`],
    ["Challenge window", d.challengeWindowSec === null ? "unknown" : `${nf.format(d.challengeWindowSec)} s`],
    ["Challenge bond", `${formatQor(d.challengeBond)} QOR`],
    ["Stake", `${formatQor(d.stakeAmount)} QOR`],
    ["Escrow", `${formatQor(d.escrowBalance)} QOR`],
    ["Posting", d.members.length === 0 ? "open to anyone" : `${d.members.length} members`],
    ["Layer id", <span key="l" className="font-mono">{d.layerId}</span>],
  ];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <header className="flex flex-col gap-8 md:flex-row md:items-center">
        <Rosette levels={levels} stage={d.stage} size={168} />
        <div className="min-w-0">
          <h1 className="break-all font-mono text-[28px] font-medium leading-tight md:text-[36px]">{d.id}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <StageBadge stage={d.stage} />
            <GradePill grade={d.grade} />
            {d.stage !== "review" && <span className="font-mono text-[13px] text-muted-foreground">{d.score}/12</span>}
            <span className="rounded-[4px] border border-hairline-strong px-1.5 py-0.5 text-[12px] text-muted-foreground">{d.settlement}</span>
            {d.status !== "active" && <span className="rounded-[4px] border border-[var(--warn)]/40 px-1.5 py-0.5 text-[12px] text-[var(--warn)]">{d.status}</span>}
          </div>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Rated by method {d.methodVersion} on {utc(d.ratedAt)}. A heuristic, not an audit.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {d.receipt && d.receipt.valid && (
              <Link href={`/verify?rollup=${d.id}&batch=${d.receipt.batchIndex}`} className="inline-flex h-11 items-center gap-2 rounded-[3px] bg-foreground px-5 text-[14.5px] font-medium text-background hover:opacity-90">
                Verify the newest batch <ArrowRight className="size-4" strokeWidth={1.75} />
              </Link>
            )}
            <StarButton rollupId={d.id} withLabel className="h-11" />
            <Link href="/rollups" className="inline-flex h-11 items-center rounded-[3px] border border-hairline-strong px-5 text-[14.5px] hover:bg-muted">
              All rollups
            </Link>
          </div>
        </div>
      </header>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-hairline bg-hairline md:grid-cols-3 lg:grid-cols-6">
        {facts.map((f) => (
          <div key={f.k} className="bg-surface p-4">
            <dt className="text-[12px] text-muted-foreground">{f.k}</dt>
            <dd className="mt-1">
              <span className="block font-mono text-[15px]">{f.v}</span>
              {f.sub && <span className="block text-[12px] text-muted-foreground">{f.sub}</span>}
              <SourceLink href={f.href} className="mt-1.5" />
            </dd>
          </div>
        ))}
      </dl>

      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-muted-foreground">
        {SECTIONS.map(([sid, label]) => (
          <a key={sid} href={`#${sid}`} className="underline decoration-hairline-strong underline-offset-4 hover:text-foreground">
            {label}
          </a>
        ))}
      </nav>

      <div className="mt-8 rounded-[10px] border border-hairline bg-surface p-5 md:p-6">
        <h2 className="text-[17px] font-medium">Funds can be lost if…</h2>
        {risk.length > 0 ? (
          <ul className="mt-3 grid gap-2.5">
            {risk.map((r) => (
              <li key={r} className="flex gap-3 text-[14.5px] leading-6">
                <TriangleAlert className="mt-1 size-4 shrink-0 text-[var(--warn)]" strokeWidth={1.75} aria-hidden />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 flex gap-3 text-[14.5px] leading-6 text-muted-foreground">
            <Check className="mt-1 size-4 shrink-0 text-[var(--good)]" strokeWidth={2.25} aria-hidden />
            Method m1 found no active risk on any of the six measures. That is not a guarantee: it cannot see off-chain promises or upgrade keys.
          </p>
        )}
        <p className="mt-4 border-t border-hairline pt-3 text-[13px] text-muted-foreground">
          {d.receipt
            ? d.receipt.valid
              ? `Newest settlement receipt (batch ${d.receipt.batchIndex}): all 6 checks pass against live chain state, checked ${utc(d.receipt.checkedAt)}.`
              : `Newest settlement receipt (batch ${d.receipt.batchIndex}) could not be verified: ${d.receipt.error ?? "a check failed"}.`
            : "No anchored batch to check yet."}
        </p>
      </div>

      <div className="mt-10 grid gap-12">
        <Section id="risks" title="Risk analysis" intro="Six risks, each with the sentence that explains its colour. Open “What this is based on” for every input, its evidence label and its source.">
          <div className="grid gap-3 md:grid-cols-2">
            {PETALS.map((p) => (d.petals[p.id] ? <PetalPanel key={p.id} petal={d.petals[p.id]!} creator={d.creator} /> : null))}
          </div>
        </Section>

        <Section id="stage" title={`Stage: ${d.stage === "review" ? "under review" : d.stage}`} intro="Stages are adapted from L2BEAT. The list below says what this rollup would need to reach the next one.">
          <StageChecklist stage={d.stage} missing={d.missingForNext} />
        </Section>

        <Section id="liveness" title="Liveness" intro="Batches this rollup submitted per day over the last 30 days. The last bar is today so far.">
          <div className="rounded-[10px] border border-hairline bg-surface p-4">{liveness ? <LivenessChart series={liveness} className="h-auto w-full" /> : <p className="text-[14px] text-muted-foreground">Liveness data is briefly unavailable.</p>}</div>
        </Section>

        <Section id="incidents" title="Fraud record" intro="Every upheld fraud challenge against this rollup. An outside watcher is an account other than the batch's submitter.">
          {incidents ? <IncidentList items={incidents} /> : <p className="text-[14px] text-muted-foreground">Incident data is briefly unavailable.</p>}
        </Section>

        <Section id="badge" title="Badge" intro="Put this rollup's live rating in a README or docs page. It shows the current stage and grade.">
          <BadgeSnippet id={d.id} origin={process.env.NEXT_PUBLIC_SITE_URL ?? "https://qorescope.vercel.app"} />
        </Section>

        <Section id="replay" title="Independent re-execution" intro="We take the data this rollup posted, run every batch ourselves from an empty ledger with the chain's own rules, and compare the roots we get with the ones the chain recorded. A match means the operator's numbers are right without trusting the operator.">
          <ReplaySummary summary={replay?.summary ?? null} id={d.id} unavailable={replay === null} />
        </Section>

        <Section id="batches" title="Batches" intro="Newest first. Anchored batches can be re-verified: the receipt is rebuilt from chain state and checked six ways.">
          {first ? <BatchTable rollupId={d.id} initial={first.items} nextCursor={first.nextCursor} /> : <p className="text-[14px] text-muted-foreground">Batch data is briefly unavailable.</p>}
        </Section>

        <Section id="config" title="Configuration" intro="As registered on chain.">
          <dl className="grid gap-px overflow-hidden rounded-[10px] border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-3">
            {config.map(([k, v]) => (
              <div key={k} className="bg-surface p-4">
                <dt className="text-[12px] text-muted-foreground">{k}</dt>
                <dd className="mt-1 text-[14px]">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Source: <SourceLink href={src(`/qorechain/rdk/v1/rollup/${id}`)} label="rollup record on the chain's REST API" />
          </p>
        </Section>
      </div>
    </div>
  );
}

export default function RollupPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-[600px] max-w-[1200px] animate-pulse px-4 py-10 motion-reduce:animate-none" aria-label="Loading rollup" />}>
      <Resolved params={params} />
    </Suspense>
  );
}

async function Resolved({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Detail id={id} />;
}
