"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { Boxes, Fingerprint, KeyRound, Landmark, ReceiptText, Scale, ScrollText, ShieldCheck, Stamp } from "lucide-react";
import { AnimatedBeam } from "@/components/ui/animated-beam";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Frame";

const Node = forwardRef<HTMLDivElement, { className?: string; children: React.ReactNode; label: string; sub?: string }>(
  ({ className, children, label, sub }, ref) => (
    <div className="flex flex-col items-center gap-2">
      <div ref={ref} className={cn("z-10 flex size-14 items-center justify-center rounded-md border border-hairline-strong bg-surface shadow-[0_2px_8px_-2px_rgb(0_0_0/0.08)]", className)}>
        {children}
      </div>
      <div className="text-center">
        <p className="text-[13px] font-medium leading-4">{label}</p>
        {sub && <p className="text-[11px] text-muted-foreground">{sub}</p>}
      </div>
    </div>
  ),
);
Node.displayName = "Node";

const ic = "size-5 text-foreground";

const LOG = [
  ["VALID", "wicketgate-pay · batch 1 · receipt 6 of 6", "VERIFIED"],
  ["VALID", "bergwacht-1 · batch 5 · receipt 6 of 6", "VERIFIED"],
  ["NOT VALID", "bergwacht-1 · batch 5 · one digit changed", "tamper test"],
  ["REFUSED", "verdict · one byte changed · BadSignature", "pqcVerify"],
  ["REFUSED", "signer without proof of possession", "pqcKeyStatus"],
  ["PUBLISHED", "verdict stored · both transactions linked", "Attestations"],
];

function RuleLog() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % LOG.length), 1600);
    return () => clearInterval(t);
  }, []);
  const rows = [0, 1, 2].map((k) => LOG[(i + k) % LOG.length]);
  return (
    <div className="mt-3 overflow-hidden rounded-[5px] border border-hairline bg-surface font-mono text-[11px] sm:text-[12px]">
      <div className="flex items-center justify-between border-b border-hairline px-3 py-2 text-muted-foreground">
        <span>checks.log</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-[var(--good)]" />behaviours our tests pin down</span>
      </div>
      {rows.map(([id, what, src], k) => (
        <div key={`${id}-${i}`} className={cn("grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3 py-1.5", k === 0 && "bg-[var(--good-soft)]")}>
          <span className={id === "VALID" || id === "PUBLISHED" ? "text-[var(--good)]" : "text-[var(--risk)]"}>{id.toLowerCase()}</span>
          <span className="truncate">{what}</span>
          <span className="hidden text-muted-foreground sm:inline">{src}</span>
        </div>
      ))}
    </div>
  );
}

export function TrustBeam({ heading = true }: { heading?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const sig = useRef<HTMLDivElement>(null);
  const receipt = useRef<HTMLDivElement>(null);
  const key = useRef<HTMLDivElement>(null);
  const chain = useRef<HTMLDivElement>(null);
  const contract = useRef<HTMLDivElement>(null);
  const verify = useRef<HTMLDivElement>(null);
  const stored = useRef<HTMLDivElement>(null);
  const beam = { containerRef: box, pathColor: "var(--ink-muted)", pathOpacity: 0.18, gradientStartColor: "#3fd08f", gradientStopColor: "#0f7b4b", duration: 4 };

  return (
    <div className="grid gap-14 lg:grid-cols-[0.85fr_1.3fr] lg:items-center">
      <div>
        {heading && (
          <>
            <Eyebrow>Why trust it</Eyebrow>
            <h2 className="font-display text-[42px] leading-[0.98] md:text-[60px]">Nothing here asks you to trust us.</h2>
            <p className="mt-5 max-w-[46ch] text-[16px] leading-7 text-muted-foreground">A forged receipt, a borrowed key or one changed word all fail, and each failure is a test in the repository.</p>
          </>
        )}
        <ul className={heading ? "mt-8 grid gap-5" : "grid gap-5"}>
          {[
            [Scale, "Receipts are re-read from chain", "We never accept a receipt a client hands us. All six checks run against live chain state."],
            [Fingerprint, "Keys come from the chain", "A signer's ML-DSA-87 key must be registered with proof of possession, and is read on chain, not from the request."],
            [Stamp, "The contract rebuilds the message", "Attestations rebuilds the signed text and runs pqcVerify, so one changed byte is refused with a named reason."],
            [Landmark, "Honest labels", "Every value is marked VERIFIED, CHAIN, DERIVED or HEURISTIC, and the method says what it cannot see."],
          ].map(([Icon, t, b]) => {
            const I = Icon as typeof Scale;
            return (
              <li key={t as string} className="flex gap-3.5">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-hairline bg-surface">
                  <I className="size-4" strokeWidth={1.6} />
                </span>
                <div>
                  <p className="text-[15px] font-medium">{t as string}</p>
                  <p className="mt-0.5 text-[14px] leading-6 text-muted-foreground">{b as string}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="relative">
        <div ref={box} className="relative flex h-[360px] w-full items-center justify-between overflow-hidden rounded-[5px] border border-hairline bg-surface px-4 sm:px-6 md:h-[400px] md:px-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--hairline-strong)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,white,transparent_75%)]" />
        <div className="flex flex-col gap-12 md:gap-16">
          <Node ref={sig} label="Your signature" sub="ML-DSA-87, in QoreX">
            <Fingerprint className={ic} strokeWidth={1.6} />
          </Node>
          <Node ref={receipt} label="Settlement receipt" sub="six checks">
            <ReceiptText className={ic} strokeWidth={1.6} />
          </Node>
        </div>
        <div className="flex flex-col gap-12 md:gap-16">
          <Node ref={key} label="Registered key" sub="pqcKeyStatus">
            <KeyRound className={ic} strokeWidth={1.6} />
          </Node>
          <Node ref={chain} label="Chain state" sub="re-read, not trusted">
            <Boxes className={ic} strokeWidth={1.6} />
          </Node>
        </div>
        <div className="flex flex-col gap-12 md:gap-16">
          <Node ref={contract} label="Attestations" sub="rebuilds the text" className="border-[var(--good)]/40 bg-[var(--good-soft)]">
            <ScrollText className="size-5 text-[var(--good)]" strokeWidth={1.6} />
          </Node>
          <Node ref={verify} label="pqcVerify" sub="precompile 0x…0a01">
            <ShieldCheck className={ic} strokeWidth={1.6} />
          </Node>
        </div>
        <Node ref={stored} label="Verdict on chain" sub="both txs linked" className="size-16 bg-foreground text-background">
          <Stamp className="size-6 text-background" strokeWidth={1.6} />
        </Node>

        <AnimatedBeam {...beam} fromRef={sig} toRef={key} />
        <AnimatedBeam {...beam} fromRef={receipt} toRef={chain} delay={0.6} />
        <AnimatedBeam {...beam} fromRef={key} toRef={contract} delay={1} />
        <AnimatedBeam {...beam} fromRef={chain} toRef={verify} delay={1.4} />
        <AnimatedBeam {...beam} fromRef={contract} toRef={verify} curvature={-20} delay={1.8} />
        <AnimatedBeam {...beam} fromRef={verify} toRef={stored} delay={2.2} />
        </div>
        <RuleLog />
      </div>
    </div>
  );
}
