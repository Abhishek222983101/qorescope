---
doc: prd
status: filled
last_updated: 2026-12-02
---

# PRD: Qorescope

## 1. Problem
QoreChain's RDK makes launching a rollup a two-minute job, and 26 already exist on testnet. Users who deposit QOR into one cannot tell a safe rollup from a risky one:
- **The configs are identical** (21 of 26: optimistic, qledger-v1, based, native DA, 1 h window).
- **The behaviour is not.** Fraud gets caught and slashed on 16 of them; some never anchor; some stopped posting two weeks ago.
- **There is no rollup view anywhere:** not in the official explorer, and not in any of the other 106 Quantum Pass entries.

## 2. Users and jobs
| User | Job | Success |
|---|---|---|
| Depositor | "Can I trust rollup X with my QOR?" | answers in < 30 s on the board or rollup page, with sources |
| Rollup team (Protocol Builders) | "Prove our rollup settles correctly." | receipt VALID + a public signed verdict + a badge in their README |
| Judge / researcher | "Is any of this true?" | every number links to its source; `pnpm verify` passes without keys |
| AI agent | "Which rollups are safest?" | MCP tools return ratings with reasons |

## 3. Features (IDs used in tests and docs)
| F | Feature | Priority | Acceptance |
|---|---|---|---|
| F-01 | Board of every rollup with stage, rosette, grade, TVS, batches, anchored share, last batch, incidents, withdrawals; sort, filter, search | must | all rollups, < 200 ms cached, both themes, 390 px |
| F-02 | Rollup page: "Funds can be lost if…", 6 petal panels with sources, stage checklist, liveness, incidents, batches with Verify | must | METHOD §7 fixture expectations shown correctly |
| F-03 | Verify a settlement receipt (6 checks) for any anchored batch; paste any receipt | must | reference batches VALID 6/6 |
| F-04 | Tamper ("Change one digit") → NOT VALID with the diff shown | must | failing checks named |
| F-05 | Publish a PQ-signed verdict on chain (QoreX sign + hybrid fee tx + contract `pqcVerify`) | must | E-14, E-15 |
| F-06 | Verdict feed | must | published verdicts with both tx links |
| F-07 | Method page (public rules, limits) | must | matches METHOD.md |
| F-08 | Watchers and incidents: leaderboard and timeline | should | 49+ incidents, 6+ watchers |
| F-09 | Public JSON API + OpenAPI | should | API.md routes |
| F-10 | Embeddable badge SVG | should | renders in a GitHub README |
| F-11 | MCP server (5 tools) | should | inspector transcript |
| F-12 | Sign in with QoreX + watchlist + change banner | could | E-17 |
| F-13 | `pnpm verify` keyless re-check + daily CI | must | N/N passed |
| F-14 | Verifier agent with spending rules | could (stretch) | E-18, E-19 |
| F-15 | Private report sealed to the operator's KEM key | could (stretch) | envelope opens only with the operator key (unit) |
| F-16 | Replay a batch from the archived inbox | could (stretch) | canonical / fraud matches chain history |

## 4. User stories (must-haves)
- **F-01:** As a depositor, I open `/rollups` and see which rollups reach Stage 1, so I can choose without reading code.
- **F-02:** As a depositor, I open a rollup and read "Funds can be lost if…" in plain words, with each claim linked to its source.
- **F-03, F-04:** As a judge, I verify a receipt and then tamper with it, to see that the check is real.
- **F-05:** As a rollup team, I publish a signed verdict about our batch that no one can forge, even after Q-Day.
- **F-13:** As a skeptic, I run one command and every claim is re-checked against chain state.

## 5. Out of scope
- Mainnet.
- Rollups on other chains.
- Investment advice.
- Telegram or email alerts.
- An editable or crowdsourced method.
- Running our own watchtower that challenges batches.
- Paying anything to users.

## 6. Success for the fest
- **Works:** a judge completes the 60-second path without a wallet.
- **Tech:** 10 kits + 7 features Verified from listed addresses.
- **PQ:** tamper tests + contract refusals demonstrated.
- **Originality:** the only rollup risk monitor.
- **UX/docs:** NiryatIQ polish, README judge path, video.
