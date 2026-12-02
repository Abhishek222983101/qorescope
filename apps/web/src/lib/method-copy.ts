/** The public wording of METHOD m1. Mirrors docs/03-SYSTEM/METHOD.md and packages/core/src/method/*; change all together. */
export interface PetalCopy {
  id: "sv" | "da" | "exit" | "seq" | "prop" | "pq";
  name: string;
  question: string;
  green: string;
  yellow: string;
  red: string;
  evidence: string;
  note?: string;
}

export const PETAL_COPY: PetalCopy[] = [
  {
    id: "sv",
    name: "State validation",
    question: "Can a wrong state be proven and undone by anyone?",
    green: "Optimistic with fraud proofs the chain can re-execute, and at least one outside watcher has proven fraud here. Or zk with a registered verification key.",
    yellow: "The same setup, but no outside watcher has ever proven fraud here, so the safety net is untested.",
    red: "No proof system the chain can check, or zk without a verification key.",
    evidence: "Rollup configuration (CHAIN) and upheld challenges (DERIVED)",
  },
  {
    id: "da",
    name: "Data availability",
    question: "Can anyone rebuild the state?",
    green: "Batch data is posted on QoreChain and is public.",
    yellow: "Data is on QoreChain but encrypted, so only members can rebuild the state.",
    red: "Data is stored outside QoreChain.",
    evidence: "Rollup configuration (CHAIN)",
    note: "QoreChain keeps posted data for about 10 days. Qorescope archives it so a batch can still be replayed later.",
  },
  {
    id: "exit",
    name: "Exit window",
    question: "Can users get their money out, and has that been proven?",
    green: "A challenge window of at least one hour, and at least one withdrawal has been paid out on chain.",
    yellow: "The exit path exists but no withdrawal has been paid, or withdrawals work but the window is under an hour.",
    red: "A window under an hour and no withdrawal ever paid, or the rollup is stopped with deposits still inside.",
    evidence: "Window and status (CHAIN), withdrawals paid (DERIVED)",
  },
  {
    id: "seq",
    name: "Sequencer failure",
    question: "Can the operator censor me?",
    green: "Based sequencing: ordering comes from the QoreChain inbox, so the operator cannot censor transactions.",
    yellow: "A single sequencer with forced inclusion through the inbox. None seen on testnet.",
    red: "Any other sequencing: one party orders transactions and could censor them.",
    evidence: "Rollup configuration (CHAIN)",
  },
  {
    id: "prop",
    name: "Proposer failure",
    question: "What if the operator stops posting batches?",
    green: "Active, with the last batch under 24 hours old, and others can step in: two or more submitters in 30 days, or posting is open.",
    yellow: "Active and the last batch is under 7 days old, but not both of the above.",
    red: "Paused or stopped, no batch for more than 7 days, or never posted a batch.",
    evidence: "Status (CHAIN), batch times and submitters (DERIVED)",
  },
  {
    id: "pq",
    name: "Post-quantum settlement",
    question: "Is settlement really signed with ML-DSA-87?",
    green: "The newest receipt passes all six checks, at least 90% of recent batches are anchored, and the creator's key possession is proven on chain.",
    yellow: "The receipt passes, but only part of the recent batches are anchored, or key possession is not proven.",
    red: "No recent batch is anchored, or the newest receipt fails.",
    evidence: "Receipt re-check (VERIFIED), anchored share (DERIVED), creator key (CHAIN)",
    note: "This petal is Qorescope's own: L2BEAT has no equivalent. A registered disclosure key is shown as a note, not scored.",
  },
];

export const STAGES = [
  { name: "Under review", rule: "Nothing to judge yet: no batch was ever posted, or a risk cannot be evaluated." },
  { name: "Stage 0", rule: "The baseline for any rollup that has settled at least one batch. Missing data availability or proof system is listed as a gap, not hidden." },
  { name: "Stage 1", rule: "State validation green. Post-quantum settlement green or yellow. Exit window green or yellow. Proposer not red. An outside watcher has been active on this rollup in the last 30 days." },
  { name: "Stage 2", rule: "Stage 1 plus all six risks green, at least one withdrawal paid, and no upheld fraud challenge against this rollup in the last 7 days." },
];

export const GRADES = [
  { g: "A", s: "11 to 12" },
  { g: "B", s: "9 to 10" },
  { g: "C", s: "7 to 8" },
  { g: "D", s: "4 to 6" },
  { g: "E", s: "0 to 3" },
];

export const EVIDENCE = [
  { tag: "VERIFIED", text: "Re-checked cryptographically just now from chain state, for example a settlement receipt or a verdict signature." },
  { tag: "CHAIN", text: "Read directly from chain state, for example the challenge window or the rollup's status." },
  { tag: "DERIVED", text: "Our arithmetic over chain data, for example the share of anchored batches or the age of the last batch." },
  { tag: "HEURISTIC", text: "A judgement this method makes, for example a petal's colour, a stage or a grade." },
];

export const LIMITS = [
  "This is a published heuristic, not an audit, and not investment advice.",
  "Testnet behaviour is not mainnet behaviour. Much testnet fraud is a deliberate drill: we list it as an incident and count outside watchers as evidence that the safety net works. A challenge made in the same transaction as the batch is marked a drill and not counted.",
  "An outside watcher means an account other than the batch's submitter. A single operator could run a second account, which the chain cannot rule out.",
  "Anchored share is measured over each rollup's newest 50 batches. Older batches of very large rollups cannot be re-verified live, because the chain's anchor history for them is too large to read.",
  "We cannot see off-chain promises, multisigs or upgrade keys.",
  "Data is at most about ten minutes old. The page footer and the health endpoint show when the indexer last ran.",
];
