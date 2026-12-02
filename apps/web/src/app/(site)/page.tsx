import Link from "next/link";
import { ArrowRight, Code2, Radar, Scale } from "lucide-react";
import { LandingHero } from "@/components/landing/LandingHero";
import { Eyebrow, Frame } from "@/components/landing/Frame";
import { SourceMarquee } from "@/components/landing/SourceMarquee";
import { KpiStrip } from "@/components/landing/KpiStrip";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { HowTo } from "@/components/landing/HowTo";
import { ScopeFeatures } from "@/components/landing/ScopeFeatures";
import { RollupPreview } from "@/components/landing/RollupPreview";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { getDailyBatches, getHeroFacts, getPreviewRollups } from "@/lib/data";

const EXPLORE = [
  { href: "/method", icon: Scale, title: "How we rate", text: "Six risks, a stage, and the exact rules behind each colour. Every rule is public and tested." },
  { href: "/watchers", icon: Radar, title: "Who catches fraud", text: "Every challenge and slash on the chain, and the accounts that keep rollups honest." },
  { href: "/developers", icon: Code2, title: "API, badge and MCP", text: "Put a rollup's stage in your README, call the JSON API, or ask your AI which rollups are safe." },
];

export default async function Home() {
  const [facts, daily, preview] = await Promise.all([getHeroFacts(), getDailyBatches(12), getPreviewRollups()]);
  return (
    <>
      <LandingHero facts={facts} />
      <SourceMarquee />
      <KpiStrip />

      <Frame id="how" inner="py-16 md:py-24">
        <HowItWorks />
      </Frame>

      <Frame id="try" tone="muted" inner="py-16 md:py-24">
        <HowTo
          title="Check it in 60 seconds. No wallet."
          intro="Three clicks show you everything the product does. Nothing to install, nothing to sign in to."
          steps={[
            { title: "Open the board", do: "Every rollup is ranked by stage, with a six-petal rosette and its last batch.", see: "all rollups sorted by stage, and why each one sits where it does.", href: "/rollups", cta: "Open the board" },
            { title: "Verify a receipt, then break it", do: "Open bergwacht-1 batch 5, watch the six checks tick, then press Change one digit.", see: "VALID with 6 of 6 checks, then NOT VALID with the changed digit marked.", href: "/verify?rollup=bergwacht-1&batch=5", cta: "Verify a receipt" },
            { title: "See a signed verdict", do: "Open the verdict feed and follow one verdict to its two transactions on the explorer.", see: "who signed it, the post-quantum signature check, and both transaction links.", href: "/verdicts", cta: "Open the feed" },
          ]}
        />
      </Frame>

      <Frame inner="py-16 md:py-24">
        <ScopeFeatures batchesPerDay={daily} />
      </Frame>

      {preview && (
        <Frame tone="muted" inner="py-16 md:py-24">
          <Eyebrow>Why it matters</Eyebrow>
          <h2 className="font-display max-w-[20ch] text-[42px] leading-[0.98] text-balance md:text-[60px]">Same configuration. Different behaviour.</h2>
          <p className="mt-4 max-w-[56ch] text-[16px] leading-7 text-muted-foreground">
            Most testnet rollups are configured identically: optimistic, based sequencing, native data, a one-hour window. What they do on chain is not identical. These are the best and the weakest, read live.
          </p>
          <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
            <RollupPreview r={preview.best} caption="Best rated today" />
            <RollupPreview r={preview.worst} caption="Weakest active optimistic rollup" />
          </div>
        </Frame>
      )}

      <Frame inner="py-16 md:py-24">
        <Eyebrow>Explore</Eyebrow>
        <h2 className="font-display max-w-[20ch] text-[42px] leading-[0.98] md:text-[60px]">Everything behind the rating.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {EXPLORE.map(({ href, icon: Icon, title, text }) => (
            <Link key={href} href={href} className="group flex flex-col rounded-md border border-hairline bg-surface p-6 transition-colors hover:border-hairline-strong">
              <span className="flex size-10 items-center justify-center rounded-[5px] border border-hairline bg-background">
                <Icon className="size-[18px]" strokeWidth={1.6} />
              </span>
              <p className="mt-5 text-[18px] font-medium">{title}</p>
              <p className="mt-1.5 flex-1 text-[14px] leading-6 text-muted-foreground">{text}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[14px]">
                Read more <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.75} />
              </span>
            </Link>
          ))}
        </div>
      </Frame>

      <Frame id="faq" tone="muted" inner="py-16 md:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="font-display max-w-[14ch] text-[42px] leading-[0.98] md:text-[60px]">What people ask first.</h2>
          </div>
          <Faq />
        </div>
      </Frame>

      <Frame inner="py-16 md:py-20">
        <FinalCta />
      </Frame>
    </>
  );
}
