"use client";

import { ArrowDownToLine, Boxes, Bot, Fingerprint, Hash, Layers, Radar, ReceiptText, ShieldAlert, Stamp, TriangleAlert } from "lucide-react";
import RevopsPipelineHero, { type PartnerLogo, type PipelineNode, type QueryPreset } from "./pipeline-hero";
import type { HeroFacts } from "@/lib/data";
import { short } from "@/lib/format";

const ic = "size-[18px] text-foreground";
const sw = 1.6;

/* Node ids are fixed by the hero's path layout; names and icons are ours. Left: what we read. Right: what comes out. */
const SOURCES: PipelineNode[] = [
  { id: "salesforce", name: "Rollups", role: "source", status: "Every rollup on testnet", category: "Chain", icon: <Layers className={ic} strokeWidth={sw} /> },
  { id: "intercom", name: "Batches", role: "source", status: "State roots, every 10 min", category: "Chain", icon: <Boxes className={ic} strokeWidth={sw} /> },
  { id: "segment", name: "ML-DSA-87 anchors", role: "source", status: "Post-quantum signatures", category: "Chain", icon: <Fingerprint className={ic} strokeWidth={sw} /> },
  { id: "mailchimp", name: "Challenges", role: "source", status: "Fraud proven, bonds slashed", category: "Chain", icon: <ShieldAlert className={ic} strokeWidth={sw} /> },
  { id: "snowflake", name: "Withdrawals", role: "source", status: "Paid out on chain", category: "Chain", icon: <ArrowDownToLine className={ic} strokeWidth={sw} /> },
];

const DESTS: PipelineNode[] = [
  { id: "slack", name: "Stage and rosette", role: "destination", status: "Six risks, one stage", category: "Rating", icon: <Radar className={ic} strokeWidth={sw} /> },
  { id: "linkedin", name: "Settlement receipt", role: "destination", status: "6 of 6 checks", category: "Proof", icon: <ReceiptText className={ic} strokeWidth={sw} /> },
  { id: "hubspot", name: "Signed verdict", role: "destination", status: "Checked by pqcVerify", category: "On chain", icon: <Stamp className={ic} strokeWidth={sw} /> },
  { id: "salesforce-dest", name: "Your AI", role: "destination", status: "Ask via MCP", category: "Agents", icon: <Bot className={ic} strokeWidth={sw} /> },
];

const dot = (tone: "ok" | "risk" | "code") => {
  const map = {
    ok: <span className="size-2 rounded-full bg-[var(--good)]" />,
    risk: <TriangleAlert className="size-3.5 text-[var(--risk)]" strokeWidth={2} />,
    code: <Hash className="size-3.5 text-foreground" strokeWidth={2} />,
  };
  return <span className="flex size-4 items-center justify-center">{map[tone]}</span>;
};
const row = (id: string, name: string, tone: "ok" | "risk" | "code", dimmed = false) => ({ id, name, company: "", lastSeen: "", avatar: dot(tone), dimmed });

/** Example questions. Their answers are real values read from Neon (facts); without them the generic wording still holds. */
function presets(f: HeroFacts | null): QueryPreset[] {
  const b = f?.bergwacht;
  const partial = b ? b.anchored < b.window * 0.9 : false;
  return [
    {
      id: "safe",
      label: "Is bergwacht-1 safe?",
      segments: [{ text: "Is " }, { text: "bergwacht-1", bold: true }, { text: " safe to deposit into?" }],
      activeSourceIds: ["salesforce", "intercom", "segment"],
      activeDestinationIds: ["slack", "linkedin"],
      contacts: [
        row("c1", b ? `Stage ${b.stage === "review" ? "under review" : b.stage}${b.grade ? ` · grade ${b.grade}` : ""}` : "Stage and grade", "code"),
        row("c2", b ? `${b.anchored} of ${b.window} recent batches anchored` : "Anchored batches", partial ? "risk" : "ok"),
        row("c3", "Newest receipt: 6 of 6 checks", "ok"),
        row("c4", b ? `${b.upheld} frauds proven and slashed` : "Fraud record", "ok"),
        row("c5", "Every value links to its source", "ok", true),
      ],
    },
    {
      id: "verify",
      label: "Verify wicketgate-pay batch 1",
      segments: [{ text: "Verify " }, { text: "wicketgate-pay", bold: true }, { text: " batch " }, { text: "1", bold: true }],
      activeSourceIds: ["salesforce", "intercom", "segment"],
      activeDestinationIds: ["linkedin", "hubspot"],
      contacts: [
        row("v1", "Rollup belongs to its layer", "ok"),
        row("v2", "Batch state root matches", "ok"),
        row("v3", "Anchor exists on chain", "ok"),
        row("v4", "Signing key read from chain", "ok"),
        row("v5", "ML-DSA-87 signature valid", "ok"),
        row("v6", "Chain binding holds", "ok"),
      ],
    },
    {
      id: "watchers",
      label: "Who catches fraud?",
      segments: [{ text: "Who " }, { text: "catches fraud", bold: true }, { text: " on QoreChain?" }],
      activeSourceIds: ["intercom", "mailchimp"],
      activeDestinationIds: ["slack", "salesforce-dest"],
      contacts: [
        ...(f?.topWatchers ?? []).map((w, i) => row(`w${i}`, `${short(w.address, 12, 4)} · ${w.won} caught`, "code")),
        row("w9", f ? `${f.independent} of ${f.upheld} by outside watchers` : "Outside watchers", "ok"),
      ],
    },
  ];
}

const KITS = ["RDK", "QoreChain SDK", "QoreSign", "QoreSeal", "QoreX", "MCP"];
const PARTNERS: PartnerLogo[] = KITS.map((n) => ({ id: n, name: n, logo: <span className="text-[15px] font-semibold tracking-[-0.01em]">{n}</span> }));

export function LandingHero({ facts }: { facts: HeroFacts | null }) {
  return (
    <RevopsPipelineHero
      showNavbar={false}
      headline="Every QoreChain rollup, rated on what it actually does."
      subtitle="On paper the rollups are identical. On chain they are not. Qorescope reads every batch, anchor, challenge and withdrawal, re-checks each post-quantum settlement receipt, and gives every rollup a stage you can verify yourself."
      ctaLabel="Open the board"
      ctaHref="/rollups"
      secondaryCtaLabel="Verify a receipt"
      secondaryCtaHref="/verify?rollup=bergwacht-1&batch=5"
      connectLabel="Re-check"
      syncLabel="Publish"
      sources={SOURCES}
      destinations={DESTS}
      presets={presets(facts)}
      defaultPresetId="safe"
      showPartnerStrip={false}
      backedByLabel="Built on"
      partners={PARTNERS}
      animatePulses
    />
  );
}
