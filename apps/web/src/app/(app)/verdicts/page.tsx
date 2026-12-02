import type { Metadata } from "next";
import { Suspense } from "react";
import { VerdictFeed } from "@/components/scope/VerdictFeed";
import { getVerdictCounts, getVerdictFeed } from "@/lib/data";

export const metadata: Metadata = {
  title: "Signed verdicts",
  description: "Verdicts about rollup batches, signed with a post-quantum key in QoreX and checked on chain by the Attestations contract.",
};

async function Feed() {
  const [feed, counts] = await Promise.all([getVerdictFeed(null, undefined, 50), getVerdictCounts()]);
  if (!feed) {
    return (
      <div className="rounded-[10px] border border-hairline bg-surface px-6 py-12 text-center">
        <p className="text-[15px] font-medium">The verdict feed is briefly unavailable.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">Nothing was lost. Reload in a moment.</p>
      </div>
    );
  }
  return (
    <>
      {counts && (
        <dl className="mb-5 flex flex-wrap gap-x-8 gap-y-2 text-[13px]">
          {[["Published", counts.published], ["Valid", counts.valid], ["Invalid", counts.invalid], ["Signers", counts.signers]].map(([k, v]) => (
            <div key={k as string}>
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-mono text-[20px] tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <VerdictFeed initial={feed.items as never} />
    </>
  );
}

export default function VerdictsPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">Signed verdicts</h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">
        Each row is someone&apos;s claim about a rollup batch (VALID or INVALID), signed with their ML-DSA-87 key in QoreX. The Attestations contract checked the signature on chain with <span className="font-mono text-[13px]">pqcVerify</span> before recording it. The contract proves who signed, not that the claim is true: use Re-check to rebuild the receipt yourself.
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-[360px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading verdicts" />}>
          <Feed />
        </Suspense>
      </div>
    </div>
  );
}
