import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RollupTable } from "@/components/scope/RollupTable";
import { getBoard } from "@/lib/data";

export const metadata: Metadata = {
  title: "Rollups",
  description: "Every QoreChain rollup ranked by stage, with a six-part risk rosette, anchored share, last batch and the frauds caught.",
};

async function Board() {
  const rows = await getBoard();
  if (!rows) {
    return (
      <div className="rounded-[10px] border border-hairline bg-surface px-6 py-12 text-center">
        <p className="text-[15px] font-medium">Rollup data is briefly unavailable.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">Nothing was lost. Reload in a moment.</p>
      </div>
    );
  }
  return <RollupTable rows={rows} />;
}

export default function RollupsPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-8 md:py-10">
      <h1 className="font-display text-[40px] leading-[1] md:text-[52px]">Rollups</h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-7 text-muted-foreground">
        Every rollup on QoreChain testnet, ranked by stage. The flower shows six risks at a glance: green is fine, yellow is untested or partial, red is a risk. Open any rollup to see why, with the source for every value.{" "}
        <Link href="/method" className="underline decoration-hairline-strong underline-offset-4 hover:text-foreground">
          How we rate
        </Link>
      </p>
      <div className="mt-8">
        <Suspense fallback={<div className="h-[480px] animate-pulse rounded-[10px] border border-hairline bg-surface motion-reduce:animate-none" aria-label="Loading rollups" />}>
          <Board />
        </Suspense>
      </div>
    </div>
  );
}
