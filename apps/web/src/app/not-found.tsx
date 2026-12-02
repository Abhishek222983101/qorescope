import Link from "next/link";
import { Mark } from "@/components/site/Mark";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-start justify-center px-6">
      <Mark className="size-8 text-ink" />
      <p className="mt-6 font-mono text-[13px] text-muted-foreground">404</p>
      <h1 className="font-display mt-2 text-[56px] leading-[0.98]">That page doesn&apos;t exist.</h1>
      <p className="mt-4 text-[16px] leading-7 text-muted-foreground">The link may be old or mistyped, or the rollup id is not one we track. Start from one of these:</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="inline-flex h-11 items-center rounded-[3px] bg-foreground px-5 text-[15px] font-medium text-background">Go to the home page</Link>
        <Link href="/rollups" className="inline-flex h-11 items-center rounded-[3px] border border-hairline-strong px-5 text-[15px]">Open the board</Link>
      </div>
    </main>
  );
}
