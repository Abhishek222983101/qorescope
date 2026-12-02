import type { Metadata } from "next";
import { PageHero } from "@/components/landing/PageHero";
import { Eyebrow, Frame } from "@/components/landing/Frame";
import { TrustBeam } from "@/components/landing/TrustBeam";
import { Rosette, PETALS, type Level } from "@/components/scope/Rosette";
import { EVIDENCE, GRADES, LIMITS, PETAL_COPY, STAGES } from "@/lib/method-copy";

export const metadata: Metadata = {
  title: "Method",
  description: "How Qorescope rates a QoreChain rollup: six risks, a stage, a grade, and what the method cannot see.",
};

const swatch: Record<"green" | "yellow" | "red", string> = { green: "bg-[var(--petal-green)]", yellow: "bg-[var(--petal-yellow)]", red: "bg-[var(--petal-red)]" };

export default function MethodPage() {
  const demo = Object.fromEntries(PETALS.map((p, i) => [p.id, (["green", "green", "yellow", "green", "red", "green"] as Level[])[i]]));
  return (
    <>
      <PageHero eyebrow="Method m1" title="How we rate a rollup.">
        A published heuristic over public chain data. Every rule is on this page, implemented in one tested file, and open to challenge.
      </PageHero>

      <Frame inner="py-14 md:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr]">
          <Rosette levels={demo} stage="1" size={220} />
          <div>
            <Eyebrow>The risk rosette</Eyebrow>
            <h2 className="font-display max-w-[22ch] text-[34px] leading-[1] md:text-[48px]">Six risks, one picture.</h2>
            <p className="mt-4 max-w-[58ch] text-[16px] leading-7 text-muted-foreground">
              Each petal is green, yellow or red with a one-sentence reason and its source. We adapted L2BEAT&apos;s Risk Rosette and Stages, because they are familiar, and added a sixth petal for what is unique to QoreChain: whether settlement is really post-quantum signed. Going clockwise from the top: state validation, data availability, exit window, sequencer failure, proposer failure, post-quantum settlement.
            </p>
            <p className="mt-3 text-[13px] text-muted-foreground">The example above is illustrative, not a real rollup.</p>
          </div>
        </div>
      </Frame>

      <Frame tone="muted" inner="py-14 md:py-20">
        <Eyebrow>The rules</Eyebrow>
        <h2 className="font-display max-w-[22ch] text-[34px] leading-[1] md:text-[48px]">What turns each petal green, yellow or red.</h2>
        <div className="mt-10 grid gap-4">
          {PETAL_COPY.map((p) => (
            <article key={p.id} className="rounded-md border border-hairline bg-surface p-5 md:p-6" id={p.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 className="text-[20px] font-medium tracking-[-0.01em]">{p.name}</h3>
                <p className="text-[14px] text-muted-foreground">{p.question}</p>
              </div>
              <dl className="mt-4 grid gap-3 md:grid-cols-3">
                {(["green", "yellow", "red"] as const).map((lvl) => (
                  <div key={lvl} className="border-t border-hairline pt-3">
                    <dt className="flex items-center gap-2 text-[13px] font-medium capitalize">
                      <span className={`size-2.5 rounded-[2px] ${swatch[lvl]}`} aria-hidden /> {lvl}
                    </dt>
                    <dd className="mt-1.5 text-[14px] leading-6 text-muted-foreground">{p[lvl]}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 max-w-[54ch] border-t border-hairline pt-3 text-[13px] leading-5 text-muted-foreground">
                <span className="font-mono text-foreground">Evidence</span> · {p.evidence}
                {p.note && <> · {p.note}</>}
              </p>
            </article>
          ))}
        </div>
      </Frame>

      <Frame inner="py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Stages</Eyebrow>
            <h2 className="font-display max-w-[16ch] text-[34px] leading-[1] md:text-[48px]">Four labels, no more.</h2>
            <ol className="mt-8 grid gap-0 border-t border-hairline">
              {STAGES.map((s) => (
                <li key={s.name} className="grid gap-1 border-b border-hairline py-4 md:grid-cols-[130px_1fr]">
                  <p className="font-mono text-[14px]">{s.name}</p>
                  <p className="text-[14px] leading-6 text-muted-foreground">{s.rule}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <Eyebrow>Score and grade</Eyebrow>
            <h2 className="font-display max-w-[16ch] text-[34px] leading-[1] md:text-[48px]">For sorting and badges.</h2>
            <p className="mt-6 max-w-[48ch] text-[15px] leading-7 text-muted-foreground">Green is 2 points, yellow 1, red or not rated 0, so the score runs 0 to 12. Stopped rollups are capped at D, and rollups under review get no grade.</p>
            <dl className="mt-6 grid grid-cols-5 border-t border-hairline">
              {GRADES.map((g) => (
                <div key={g.g} className="border-b border-r border-hairline py-4 text-center last:border-r-0">
                  <dt className="font-mono text-[22px]">{g.g}</dt>
                  <dd className="mt-1 text-[12px] text-muted-foreground">{g.s}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10">
              <Eyebrow>Evidence labels</Eyebrow>
            </div>
            <ul className="grid gap-3">
              {EVIDENCE.map((e) => (
                <li key={e.tag} className="grid gap-1 md:grid-cols-[110px_1fr]">
                  <span className="font-mono text-[12px] text-foreground">{e.tag}</span>
                  <span className="text-[14px] leading-6 text-muted-foreground">{e.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Frame>

      <Frame tone="muted" inner="py-14 md:py-20">
        <TrustBeam />
      </Frame>

      <Frame id="limits" inner="py-14 md:py-20">
        <Eyebrow>Limits</Eyebrow>
        <h2 className="font-display max-w-[20ch] text-[34px] leading-[1] md:text-[48px]">What this method cannot see.</h2>
        <ul className="mt-8 grid max-w-[58ch] gap-4">
          {LIMITS.map((l) => (
            <li key={l} className="flex gap-3 text-[15px] leading-7 text-muted-foreground">
              <span className="mt-[11px] size-1.5 shrink-0 rounded-full bg-hairline-strong" aria-hidden />
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-[14px] text-muted-foreground">
          Found a rule you disagree with? The method is one tested file,{" "}
          <a className="underline decoration-hairline-strong underline-offset-4 hover:text-foreground" href="https://github.com/Abhishek222983101/qorescope/tree/main/packages/core/src/method">
            packages/core/src/method
          </a>
          , and an issue is welcome.
        </p>
      </Frame>
    </>
  );
}
