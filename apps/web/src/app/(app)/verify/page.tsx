import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { VerifyPanel } from "@/components/scope/VerifyPanel";
import { CHECKS } from "@/lib/receipt-checks";
import { getVerifyOptions } from "@/lib/data";

export const metadata: Metadata = {
  title: "Verify a receipt",
  description: "Rebuild a QoreChain rollup's post-quantum settlement receipt from chain state and check it six ways. Change one digit and watch it fail.",
};

async function Panel() {
  const options = await getVerifyOptions();
  if (!options) return <p className="rounded-[10px] border border-hairline bg-surface px-6 py-10 text-[14.5px] text-muted-foreground">The list of rollups is briefly unavailable. Reload in a moment.</p>;
  return (
    <Suspense fallback={<div className="h-[420px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading" />}>
      <VerifyPanel options={options} />
    </Suspense>
  );
}

export default function VerifyPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">Verify a receipt</h1>
      <p className="mt-3 max-w-[64ch] text-[15px] leading-7 text-muted-foreground">
        Every anchored batch has a settlement receipt: a post-quantum (ML-DSA-87) signature over the rollup&apos;s state. Pick a batch and Qorescope rebuilds the receipt from chain state and checks it six ways. Then change one digit and watch the chain refuse it.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-[420px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading" />}>
          <Panel />
        </Suspense>
      </div>

      <section className="mt-14 border-t border-hairline pt-10" aria-labelledby="how">
        <h2 id="how" className="text-[22px] font-medium tracking-[-0.01em]">What the six checks mean</h2>
        <p className="mt-1.5 max-w-[64ch] text-[14.5px] leading-6 text-muted-foreground">
          All six are re-run from chain state each time. The check is the QoreChain RDK&apos;s own receipt verifier; Qorescope only builds the receipt and shows the answer.{" "}
          <Link href="/method" className="underline decoration-hairline-strong underline-offset-4 hover:text-foreground">
            How the ratings use it
          </Link>
        </p>
        <ol className="mt-6 grid gap-px overflow-hidden rounded-[10px] border border-hairline bg-hairline md:grid-cols-2">
          {CHECKS.map((c, i) => (
            <li key={c.key} className="bg-surface p-4">
              <p className="font-mono text-[12px] text-muted-foreground">{i + 1}</p>
              <p className="mt-1 text-[15px] font-medium">{c.name}</p>
              <p className="mt-1 text-[13.5px] leading-6 text-muted-foreground">{c.means}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 max-w-[64ch] text-[13.5px] leading-6 text-muted-foreground">
          Limit: for rollups with very long histories (for example sealed-scouts-1) the chain&apos;s list of past anchors is too large to read, so only the newest anchored batch can be checked live. Batches that were never anchored, or were rejected after a fraud challenge, have no receipt.
        </p>
      </section>
    </div>
  );
}
