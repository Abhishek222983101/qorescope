// Generates docs/PROOF.md from docs/evidence/INDEX.md (claims) and docs/evidence/checks.json (what `pnpm verify` re-checks).
//   node scripts/proof.mjs
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../", import.meta.url);
const index = readFileSync(new URL("docs/evidence/INDEX.md", root), "utf8");
const checks = JSON.parse(readFileSync(new URL("docs/evidence/checks.json", root), "utf8"));
const rows = index.split("\n").filter((l) => /^\| E-/.test(l));
const link = (c) => (c.hash ? `[${c.hash.slice(0, 10)}…](https://dashboard.qorechain.io/explorer/tx/${c.hash})` : `\`${c.address}\``);
const out = [
  "# Proof",
  "",
  "Every claim Qorescope makes, with the transaction or page that proves it. **Generated** by `node scripts/proof.mjs` from `docs/evidence/INDEX.md`; do not edit by hand.",
  "",
  "The live version, re-read from the chain as the page loads, is <https://qorescope.vercel.app/proof>. To re-check from a terminal with no keys: `pnpm verify --site https://qorescope.vercel.app`.",
  "",
  "Who signed what: **E-21 and sign-in use the real QoreX extension.** E-12 and the publisher registrations are our service. E-16, E-17 and E-20 were sent by our automated test stand-in wallet, which uses real keys and the same libraries but is not the extension.",
  "",
  "## What `pnpm verify` re-checks on chain",
  "",
  "| Id | Kind | Reference | What |",
  "|---|---|---|---|",
  ...checks.map((c) => `| ${c.id} | ${c.kind} | ${link(c)} | ${c.what} |`),
  "",
  "## Every claim (E-xx)",
  "",
  "| E | Claim | Evidence | Date |",
  "|---|---|---|---|",
  ...rows,
  "",
];
writeFileSync(new URL("docs/PROOF.md", root), out.join("\n"));
console.log(`wrote docs/PROOF.md (${rows.length} claims, ${checks.length} live checks)`);
