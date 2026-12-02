"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const QA = [
  {
    q: "Is this an audit?",
    a: "No. Qorescope applies a published method (m1) to public chain data and shows its working. It is a heuristic, not an audit and not investment advice. The Method page lists every rule and what we cannot see.",
  },
  {
    q: "Where does the data come from?",
    a: "Straight from the QoreChain testnet: rollups, batches, anchors, challenges, withdrawals and deposits, read every ten minutes into our own database. Every value carries a label (VERIFIED, CHAIN, DERIVED or HEURISTIC) and a link to its source.",
  },
  {
    q: "Why do so many rollups show fraud?",
    a: "Much testnet fraud is deliberate: teams run drills. We list every incident and count outside watchers (accounts other than the operator) as evidence that the safety net works. A challenge made in the same transaction as the batch is marked a drill and not counted.",
  },
  {
    q: "Can I verify without trusting you?",
    a: "Yes. A receipt is rebuilt and checked against live chain state in six ways; change one digit and it fails. A single command, pnpm verify, re-checks our claims from your own machine without keys.",
  },
  {
    q: "What does post-quantum mean here?",
    a: "Rollup settlements are anchored with ML-DSA-87 (Dilithium-5) signatures, and the receipt check verifies them against the creator's registered key. Verdicts use the same signature, checked on chain by the pqcVerify precompile, so a quantum attacker who can forge classical keys still cannot forge one.",
  },
];

export function Faq() {
  return (
    <Accordion className="w-full">
      {QA.map((x) => (
        <AccordionItem key={x.q} value={x.q} className="border-hairline">
          <AccordionTrigger className="py-5 text-left text-[17px] font-medium hover:no-underline">{x.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-[15px] leading-7 text-muted-ink">{x.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
