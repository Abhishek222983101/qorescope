---
doc: submission-kit
status: filled
last_updated: 2026-12-03
---

# Submission kit (everything for the project page and the video)

Deadline: **Thu 3 Dec 05:29 IST** (2 Dec 23:59 UTC). Nothing here has been submitted; the project page is edited and submitted by the owner.

## 1. Links to paste
| Field | Value |
|---|---|
| Repository (public, MIT) | https://github.com/Abhishek222983101/qorescope |
| Live demo | https://qorescope.vercel.app |
| Proof page (start here) | https://qorescope.vercel.app/proof |
| Contract (EVM, testnet) | `0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798` |
| Real QoreX hybrid transaction (E-21) | https://dashboard.qorechain.io/explorer/tx/9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B |
| **Verdict published with the real QoreX extension (E-28)** | https://dashboard.qorechain.io/explorer/tx/0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3 |
| Its hybrid-signed fee (E-27) | https://dashboard.qorechain.io/explorer/tx/3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830 |
| Verdict published by our test wallet (E-20) | https://dashboard.qorechain.io/explorer/tx/0x365e37655ed1b4c8d0298e5f1b416822e1a2e47cddd17900a33bef82a912cf6e |
| API / OpenAPI / MCP | https://qorescope.vercel.app/developers · /api/openapi.json · /api/mcp |

**Addresses to list on the page** (public, testnet): publisher and relayer `qor1xyrrcmv5x5da80jc6nwgfax9e4d8tl4j2zehk7`; owner's QoreX wallet (sent the hybrid transaction) `qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh`; QoreX account used to sign in `qor12wdah9zyzl96u4fy6zz44zpnatsangmktst9j7`.

## 2. Text blocks (all statements are true as of 3 Dec; see LIMITS)

**Tagline:** The independent risk monitor for QoreChain rollups.

**About (short):**
On paper, QoreChain's rollups are identical. On chain they behave very differently. Qorescope reads every rollup's batches, ML-DSA-87 anchors, fraud challenges and withdrawals, rates each one with an L2BEAT-style stage and a six-part risk rating (every number links to its on-chain source), and re-runs the batches we can replay to check the operator's roots. Anyone can re-verify a settlement receipt in one click and watch it fail when a single digit changes. With QoreX you can publish a verdict signed with ML-DSA-87 that our contract checks on chain with `pqcVerify`. A Proof page re-checks every claim against the chain, and `pnpm verify` does the same from a fresh clone with no keys.

**How it's made:** TypeScript monorepo (pnpm): Next.js 16 web app and API on Vercel; an indexer in GitHub Actions filling Postgres (Neon); a rating engine with published rules; `@qorechain/rdk` for receipts and independent re-execution; a Solidity contract (Foundry, 27 tests) that rebuilds the signed bytes itself and calls the `pqcKeyStatus` and `pqcVerify` precompiles; QoreX for connecting, signing and hybrid transactions; an MCP server, OpenAPI document and README badges. 96 web, 160 core, 12 database and 27 contract tests, plus 40 browser tests that also run daily against the deployed site.

**What is real and what is not** (put this on the page, it earns trust): one verdict was signed and paid with the real QoreX extension (E-27, E-28), as were the hybrid transfer (E-21), sign-in and the Telegram link; two earlier demonstration verdicts were sent by our automated test wallet using real keys. Re-execution covers rollups of up to 100 batches whose data the chain still holds; older or larger ones say "can't replay" and why.

## 3. Video (about 2 minutes, screen recording, narrate calmly)
| Time | Do | Say |
|---|---|---|
| 0:00 | open https://qorescope.vercel.app | "On paper the rollups are identical. On chain they are not. Qorescope shows the difference." |
| 0:15 | Rollups board, open `bergwacht-1` | "Every rollup, rated. Six risks, and the source of every number." Scroll to the reasons. |
| 0:35 | the **Independent re-execution** section | "We re-run the batches from the posted data. Ten of ten match the roots the chain recorded." |
| 0:50 | `/verify` for `bergwacht-1` batch 5 → **Change one digit** | "Six checks pass against live chain state. Change one digit and five fail, with the chain's own reason." |
| 1:10 | Connect QoreX (testnet) → sign → pay → published | "I sign this exact text with my post-quantum key in QoreX. The contract checks it on chain." Open the verdict in `/verdicts` and the explorer link. |
| 1:45 | `/proof` | "Every claim is re-read from the chain: the real QoreX transaction, the contract, the signature the chain verified." |
| 2:00 | end on `pnpm verify` output or the README | "Limits are listed, and anyone can check all of this without trusting us." |

Do not click "Withdraw" anywhere on other projects' pages and do not show seed phrases. Have QoreX on the testnet first (version number seven times, Developer mode).

## 4. Cover
`docs/cover.png` is 1200 by 630 (the same image the site serves for link previews). Replace it with your own if you prefer.

## 5. Final checklist before you press submit
- [ ] Repository is public, MIT, README renders, no secrets (CI checks the bundle; run `git grep -i mnemonic` if unsure).
- [ ] https://qorescope.vercel.app/proof shows all on-chain claims green.
- [ ] `/health` is ok (data fresh): https://qorescope.vercel.app/api/health
- [x] One real verdict published through the QoreX extension (E-27, E-28).
- [ ] Project page: links, addresses, About, How it's made, video, cover filled in; the tick list matches reality (do not tick what you cannot show).
- [ ] Submitted before 05:29 IST; screenshot of the confirmation.
