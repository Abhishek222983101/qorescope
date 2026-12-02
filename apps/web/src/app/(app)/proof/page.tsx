import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Check, CircleAlert, Minus } from "lucide-react";
import { SourceLink } from "@/components/scope/SourceLink";
import { TimeAgo } from "@/components/scope/TimeAgo";
import { CONTRACT, EVIDENCE, GROUPS, REPO, type Actor, type Evidence, type Group } from "@/lib/evidence";
import { getProofChecks, type CheckResult } from "@/lib/proof-checks";
import { getReplayTotals } from "@/lib/data";

export const metadata: Metadata = {
  title: "Proof",
  description: "Every claim Qorescope makes, with the transaction or address that proves it, re-checked against QoreChain each time you open this page.",
};

const ACTOR: Record<Actor, { label: string; hint: string }> = {
  qorex: { label: "Real QoreX wallet", hint: "Signed in the QoreX browser extension by a person." },
  "test-wallet": { label: "Test wallet, real keys", hint: "Signed by our automated test stand-in using real keys and the same libraries. Not the extension." },
  service: { label: "Qorescope service", hint: "Sent by Qorescope's own publisher account." },
  none: { label: "No wallet needed", hint: "You can try this yourself in the browser." },
};

function Status({ r }: { r?: CheckResult }) {
  if (!r) return <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground"><Minus className="size-3.5" aria-hidden /> Verified by the linked test or page, not by one transaction</span>;
  if (r.ok === true) return <span className="inline-flex items-start gap-1.5 text-[12.5px] text-[var(--good)]"><Check className="mt-0.5 size-3.5 shrink-0" strokeWidth={2.5} aria-hidden /> <span><span className="sr-only">Chain confirms: </span>{r.text}</span></span>;
  if (r.ok === false) return <span className="inline-flex items-start gap-1.5 text-[12.5px] text-[var(--risk)]"><CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden /> <span><span className="sr-only">Check failed: </span>{r.text}</span></span>;
  return <span className="inline-flex items-start gap-1.5 text-[12.5px] text-[var(--warn)]"><CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {r.text}</span>;
}

function Card({ e, r }: { e: Evidence; r?: CheckResult }) {
  const a = ACTOR[e.actor];
  return (
    <li id={e.id} className="scroll-mt-20 rounded-[10px] border border-hairline bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[12px] text-muted-foreground">{e.id}</span>
        <span title={a.hint} className="rounded-[4px] border border-hairline-strong px-1.5 py-0.5 text-[11.5px] text-muted-foreground">{a.label}</span>
      </div>
      <h3 className="mt-2 text-[15.5px] font-medium leading-snug">{e.title}</h3>
      <p className="mt-1.5 text-[13.5px] leading-6 text-muted-foreground">{e.detail}</p>
      <div className="mt-3"><Status r={r} /></div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {e.links.map((l) => (l.href.startsWith("/") ? <Link key={l.href} href={l.href} className="text-[13px] underline decoration-hairline-strong underline-offset-4 hover:text-foreground">{l.label}</Link> : <SourceLink key={l.href} href={l.href} label={l.label} />))}
      </div>
    </li>
  );
}

const RUBRIC: { weight: string; criterion: string; where: { label: string; href: string }[]; how: string }[] = [
  { weight: "25%", criterion: "Works as described", where: [{ label: "Try the judge path", href: "/verify?rollup=bergwacht-1&batch=5" }, { label: "Browser tests", href: `${REPO}/tree/main/apps/web/e2e` }], how: "Open a receipt, watch six checks pass, change one digit, watch it fail. Rate every rollup, publish a verdict, sign in. more than 40 browser tests run against the deployed site every day." },
  { weight: "25%", criterion: "QoreChain tech used, verified in the repo and on chain", where: [{ label: "Contract on chain", href: "#E-09" }, { label: "Source", href: `${REPO}/blob/main/contracts/src/Attestations.sol` }], how: "RDK receipts and anchors, ML-DSA-87 via pqcVerify and pqcKeyStatus, hybrid transactions through QoreX, EVM windows, QoreSign, SDK, MCP." },
  { weight: "20%", criterion: "Post-quantum correctness and security", where: [{ label: "Threat model", href: `${REPO}/blob/main/docs/THREAT_MODEL.md` }, { label: "Refusals proven", href: "#E-12" }], how: "The contract rebuilds the signed bytes itself, requires proof of possession, refuses replays and tampering, and every refusal has a test. Limits are listed, not hidden." },
  { weight: "15%", criterion: "Originality", where: [{ label: "The method", href: "/method" }, { label: "The board", href: "/rollups" }], how: "An independent, sourced risk rating for rollups, plus signed verdicts anyone can publish and re-check. Not another transaction demo." },
  { weight: "15%", criterion: "Clarity, UX and documentation", where: [{ label: "Developers", href: "/developers" }, { label: "README", href: `${REPO}#readme` }], how: "Plain-language pages, nothing requires a demo from us, every number links to its source, 0 serious accessibility findings." },
];

async function Body() {
  const [{ results, checkedAt }, replay] = await Promise.all([getProofChecks(), getReplayTotals()]);
  const checks = EVIDENCE.filter((e) => e.check);
  const ok = checks.filter((e) => results[e.id]?.ok === true).length;
  const order = Object.keys(GROUPS) as Group[];
  return (
    <>
      <p className="mt-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[10px] border border-hairline bg-surface px-4 py-3 text-[13.5px]">
        <span className="font-mono text-[20px] tabular-nums">{ok}/{checks.length}</span>
        <span>on-chain claims confirmed by the chain, checked <TimeAgo epoch={checkedAt} />.</span>
      </p>

      {replay && replay.match + replay.diff > 0 && (
        <section aria-labelledby="replay" className="mt-12">
          <h2 id="replay" className="text-[22px] font-medium">We re-ran the rollups ourselves</h2>
          <p className="mt-1 max-w-[70ch] text-[14px] leading-6 text-muted-foreground">
            Beyond checking receipts, Qorescope replays each rollup&apos;s posted data from an empty ledger with the chain&apos;s own rules and compares the roots with the ones the chain recorded. This is read from our database, filled by <span className="font-mono text-[12.5px]">pnpm replay</span>.
          </p>
          <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
            {[["Batches re-executed, roots match", replay.match, "text-[var(--good)]"], ["Batches that differ", replay.diff, replay.diff > 0 ? "text-[var(--risk)]" : ""], ["Rollups fully matched", replay.rollupsFullyMatched, ""], ["Could not replay (data pruned)", replay.unavailable, "text-muted-foreground"]].map(([k, v, c]) => (
              <div key={k as string}>
                <dt className="text-[12.5px] text-muted-foreground">{k}</dt>
                <dd className={`font-mono text-[28px] tabular-nums ${c}`}>{(v as number).toLocaleString("en-US")}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[13px] text-muted-foreground">
            Per rollup: open any rollup page and look for “Independent re-execution”, or call <Link href="/api/v1/rollups/bergwacht-1/replay" className="underline decoration-hairline-strong underline-offset-4">/api/v1/rollups/bergwacht-1/replay</Link>.
          </p>
        </section>
      )}

      <section aria-labelledby="rubric" className="mt-12">
        <h2 id="rubric" className="text-[22px] font-medium">Where to look, by judging criterion</h2>
        <div className="mt-4 overflow-x-auto rounded-[10px] border border-hairline bg-surface" tabIndex={0} role="region" aria-label="Judging criteria and where to see each one">
          <table className="w-full min-w-[760px] text-left text-[13.5px]">
            <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
              <tr><th scope="col" className="px-3 py-2.5 font-medium">Weight</th><th scope="col" className="px-3 py-2.5 font-medium">Criterion</th><th scope="col" className="px-3 py-2.5 font-medium">What to open</th><th scope="col" className="px-3 py-2.5 font-medium">What you will see</th></tr>
            </thead>
            <tbody className="divide-y divide-hairline align-top">
              {RUBRIC.map((r) => (
                <tr key={r.criterion}>
                  <td className="px-3 py-3 font-mono tabular-nums">{r.weight}</td>
                  <td className="px-3 py-3 font-medium">{r.criterion}</td>
                  <td className="px-3 py-3"><span className="flex flex-col gap-1.5">{r.where.map((w) => (w.href.startsWith("http") ? <SourceLink key={w.href} href={w.href} label={w.label} /> : <Link key={w.href} href={w.href} className="underline decoration-hairline-strong underline-offset-4">{w.label}</Link>))}</span></td>
                  <td className="px-3 py-3 leading-6 text-muted-foreground">{r.how}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {order.map((g) => (
        <section key={g} aria-labelledby={`g-${g}`} className="mt-12">
          <h2 id={`g-${g}`} className="text-[22px] font-medium">{GROUPS[g].title}</h2>
          <p className="mt-1 max-w-[70ch] text-[14px] leading-6 text-muted-foreground">{GROUPS[g].blurb}</p>
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {EVIDENCE.filter((e) => e.group === g).map((e) => (
              <Card key={e.id} e={e} r={results[e.id]} />
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="own" className="mt-12">
        <h2 id="own" className="text-[22px] font-medium">Check it without trusting us</h2>
        <p className="mt-1 max-w-[70ch] text-[14px] leading-6 text-muted-foreground">Nothing on this page needs our word. These commands read the chain directly.</p>
        <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-[10px] border border-hairline bg-surface p-4 font-mono text-[12.5px] leading-6">{`# the contract's code contains both post-quantum precompile addresses
curl -s -X POST https://evm-testnet.qore.host -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_getCode","params":["${CONTRACT}","latest"]}' | grep -o '0000000000000000000000000000000000000a0[12]' | sort -u

# a real QoreX transaction and the chain's hybrid-signature event
curl -s https://api-testnet.qore.host/cosmos/tx/v1beta1/txs/9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B | grep -o 'pqc_hybrid_verify'

# every claim, from a fresh clone, with no keys
git clone ${REPO} && cd qorescope && pnpm install && pnpm verify`}</pre>
      </section>
    </>
  );
}

export default function ProofPage() {
  return (
    <div className="w-full max-w-[1280px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">Proof</h1>
      <p className="mt-3 max-w-[66ch] text-[15px] leading-7 text-muted-foreground">
        Every claim Qorescope makes, with the transaction, address or page that proves it. Each on-chain item is read from QoreChain again when this page is built, so a green mark means the chain says so now. We label who signed each one, including the ones our test wallet signed, and the things we could not do are on the{" "}
        <a href={`${REPO}/blob/main/docs/LIMITS.md`} target="_blank" rel="noreferrer noopener" className="underline decoration-hairline-strong underline-offset-4">limits page</a>.
      </p>
      <Suspense fallback={<div className="mt-8 h-[400px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Checking the chain" />}>
        <Body />
      </Suspense>
    </div>
  );
}
