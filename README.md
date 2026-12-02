# Qorescope

![Qorescope](docs/cover.png)

**The independent risk monitor for QoreChain rollups.** It reads every rollup's batches, ML-DSA-87 anchors, fraud challenges and withdrawals straight from the chain, rates each one (an L2BEAT-style stage and a six-part risk rating, every number linked to its source), lets anyone re-verify a batch's post-quantum settlement receipt in one click, and lets people publish a **verdict signed with ML-DSA-87 in QoreX** that our contract checks on chain with `pqcVerify`.

Built for **Build Before Q-Day: the QoreChain Developer Fest**, track **Quantum Pass**. Project page: <https://build.qorechain.io/p/qorescope> · Live: <https://qorescope.vercel.app> · Licence: MIT.

## Check it in 60 seconds, no wallet

| Do this | You will see |
|---|---|
| Open [a real receipt](https://qorescope.vercel.app/verify?rollup=bergwacht-1&batch=5) | six checks pass against live chain state |
| Press **Change one digit** on that page | five of the six fail, with the chain's own reason |
| Open [Proof](https://qorescope.vercel.app/proof) | every claim below, re-read from the chain as the page loads |

Or from a terminal, with no keys and no database: `pnpm install && pnpm verify --site https://qorescope.vercel.app`.

![The Proof page: every claim re-checked against the chain, mapped to the judging criteria](docs/screens/p11/proof-light-desktop.png)

![A rollup page: six risks with sources, stage, fraud record, independent re-execution and batches](docs/screens/p11/rollups_bergwacht-1-light-desktop.png)

## How it works

```mermaid
flowchart LR
  C[(QoreChain REST<br/>rollups, batches, anchors,<br/>challenges, withdrawals)] -->|every 10 min| I[Indexer<br/>GitHub Actions]
  I --> D[(Postgres)]
  D --> R[Rating engine m1<br/>stage + six petals]
  R --> W[Web app + API + MCP + badge]
  C -->|live, per request| V[Receipt verifier<br/>RDK, six checks]
  V --> W
  U[Person with QoreX] -->|1 sign verdict text<br/>ML-DSA-87| W
  U -->|2 hybrid-signed fee tx| C
  W -->|3 relayer publishes| A{{Attestations contract}}
  A -->|pqcKeyStatus + pqcVerify<br/>rebuilds the signed bytes| C
  A --> F[Public verdict feed]
```

## Quantum Pass: what the track asks and where it is shown

| Requirement | How Qorescope meets it | Proof |
|---|---|---|
| The app connects QoreX itself | `Connect QoreX` in the header; sign-in, verdicts and payments all go through `window.qorex.native` | [`apps/web/src/lib/qorex.ts`](apps/web/src/lib/qorex.ts) |
| A hybrid-signed (secp256k1 + ML-DSA-87) transaction sent through QoreX, verified on chain | A transfer and a verdict fee from real QoreX wallets; the chain emitted `pqc_hybrid_verify` = `verified` | E-21: [tx `9A49CFBF…EF9B`](https://dashboard.qorechain.io/explorer/tx/9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B); E-27: [fee tx `3D7408CC…0830`](https://dashboard.qorechain.io/explorer/tx/3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830) |
| A post-quantum verdict from a real QoreX wallet, verified by the contract | signed in QoreX, paid, then `Attestations.publish` ran `pqcVerify` | E-28: [verdict tx `0xec5ac1a6…96c3`](https://dashboard.qorechain.io/explorer/tx/0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3) |
| Post-quantum signature checked on chain | `Attestations` calls `pqcKeyStatus` and `pqcVerify`; rebuilds the signed bytes itself; refuses tampering, replays, expiry and unproven keys | [contract `0xb3ea…4798`](https://dashboard.qorechain.io/explorer/tx/0xfaf139236e65c7c2ecf9c719760282afaabfd8e154cabe922f6d72ddadf676c1), 27 Foundry tests, E-09, E-12 |

Every item, with who signed it (real QoreX, our test wallet with real keys, or our service), is on [`/proof`](https://qorescope.vercel.app/proof) and in [`docs/PROOF.md`](docs/PROOF.md).

## What is in it

| Surface | What it does |
|---|---|
| `/rollups` | every rollup on the chain, ranked by stage, with a six-petal rosette, anchored share, last batch, frauds caught; filter, search, sort |
| `/rollups/{id}` | why the rating is what it is: six risks with the sentence and the source of every input, stage checklist, liveness, fraud record, batches, badge |
| `/rollups/{id}` (re-execution) | an **independent replay** of each batch from the posted data, compared with the roots the chain recorded |
| `/verify` | rebuild a batch's settlement receipt from chain state and run the six RDK checks; change one digit and watch it fail; publish a signed verdict |
| `/verdicts` | the public feed of signed verdicts with both transaction links and a Re-check link |
| `/watchers` | accounts that proved fraud, how fast, and every incident |
| `/watchlist` | sign in with QoreX, star rollups, get told if a stage or grade changed: a banner on your next visit, and **Telegram alerts** (@qorescope_alerts_bot) for rating changes and upheld fraud |
| `/api/v1/feed` | an Atom feed of rating changes and fraud proofs, no account needed |
| `/proof` | every claim re-checked against the chain, mapped to the judging criteria |
| `/method`, `/developers` | the published rating rules; the API, OpenAPI document, MCP server and badge |
| API | 26 live routes, RFC 9457 errors, rate limits; `/api/openapi.json`; `/api/mcp` (5 read-only tools); `/api/badge/{id}` |

## QoreChain kits used (and where)

| Kit | Used for | File |
|---|---|---|
| `@qorechain/rdk` 0.9.0 | settlement receipts, six-check verification, qledger data | `packages/core/src/chain/receipts.ts` |
| `@qorechain/qoresign` 0.2.0 | message signing format, signature verification against the on-chain key | `apps/web/src/lib/verdicts.ts`, `auth-verify.ts` |
| `@qorechain/sdk` 0.14.0 | hybrid signing, EVM windows, key registration (publisher) | `apps/web/src/lib/relayer.ts`, `scripts/` |
| `@qorechain/evm` 0.14.0 | EVM window cost and status | `apps/web/src/lib/relayer.ts` |
| `@qorechain/qorex-types` | the `window.qorex` API shapes | `apps/web/src/lib/qorex.ts` |
| PQC precompiles `0x…0a01`, `0x…0a02` | on-chain signature and key checks | `contracts/src/Attestations.sol` |

## How it compares

From each team's public project page on 3 December 2026. We list what their page states; "not stated" is not "absent".

| | Qorescope | Qorva | Vigil Watchtower | Wicketgate | SDIQT |
|---|---|---|---|---|---|
| Rates **every** rollup (stage + grade + six risks, sourced) | yes, 29 | board of 21, PQC hygiene score | audit of other rollups | board of rollups | not stated |
| Verifies post-quantum settlement receipts | yes, live | yes | contract records anchors | checks signatures | own receipts |
| Shows a tampered receipt failing | yes, one click | not stated | not stated | not stated | not stated |
| Re-executes batches | **yes for rollups up to 100 batches whose data the chain still holds** (see limits) | yes | yes | yes | yes (STARK) |
| Users publish a post-quantum **signed verdict**, verified by `pqcVerify` | yes | not stated | not stated | watchers sign attestations | not stated |
| Real QoreX hybrid transaction as evidence | yes (E-21) | built on QoreX | not stated | not stated | not stated |
| Public API + OpenAPI + MCP + badge + feed | yes | badges, CLI/CI | not stated | not stated | not stated |
| Alerts (Telegram) | yes, per watchlist | yes | not stated | not stated | not stated |
| Runs its own rollup | no (independent by design) | yes | yes | yes | yes |

Qorescope is deliberately independent: it does not run a rollup, so it has no reason to flatter one. Where others replay more than we do (we skip rollups over 100 batches and ones whose data the chain has pruned), the page says "can't replay" and why instead of guessing.

## Run it locally

```bash
pnpm install
cp .env.example .env            # DATABASE_URL, KV_*, SESSION_SECRET, CRON_SECRET (names only in the example)
pnpm db:migrate && pnpm index   # fill the database from the chain (about a minute)
pnpm dev                        # http://localhost:3000
pnpm test                       # core, db, web, worker, contracts (Foundry)
pnpm verify                     # re-check the chain claims and receipts, no keys needed
```

Browser tests: `pnpm --filter @qorescope/web exec playwright test` (local build on :3100, or `BASE_URL=https://qorescope.vercel.app`). Tests that send real testnet transactions need `E2E_CHAIN=1` and the publisher key file.

## Documents

[PROOF](docs/PROOF.md) · [LIMITS](docs/LIMITS.md) · [THREAT_MODEL](docs/THREAT_MODEL.md) · [AI_USAGE](AI_USAGE.md) · [SECURITY](SECURITY.md) · [method m1](docs/03-SYSTEM/METHOD.md) · [architecture](docs/03-SYSTEM/SYSTEM-ARCHITECTURE.md) · [decisions](docs/04-DELIVERY/DECISIONS.md) · [evidence index](docs/evidence/INDEX.md)

## Credits

QoreChain's kits and docs; `create-qorechain-dapp`; the workshop receipt flow; L2BEAT (now ETHBEAT), whose published stage definitions our stages adapt (not endorsed by them); the Bouncer pattern of rebuilding the signed message on chain; Wicketgate, Vigil and Qorva as related work; NiryatIQ UI shell; shadcn/ui and Magic UI components (MIT); Next.js, Drizzle, Neon, Upstash, jose, viem, cosmjs, Playwright, Foundry.

MIT licensed. Testnet only. A heuristic, not an audit.
