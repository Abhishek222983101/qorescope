---
doc: method
status: filled
last_updated: 2026-12-02
---

# METHOD: how Qorescope rates a rollup (method version `m1`)

The public `/method` page renders this file's §1–§6 in plain words. `packages/core/method/*` implements it exactly. **Change a rule → bump to `m2`, add a DECISIONS row, update fixtures and tests.**

Adapted from L2BEAT's Risk Rosette and Stages (credited). It is a **heuristic, not an audit.** On testnet, many "frauds" are deliberate drills. We list them as incidents, and also count them as evidence that the watchers work.

## 0. Inputs (all from Neon, filled by the indexer)
REST field names are `[OBSERVED 2 Dec]` from `/qorechain/rdk/v1/rollup/bergwacht-1` and `/batches/bergwacht-1`.

| Input | Source field / query |
|---|---|
| `settlement` | `rollup.settlement_mode` (`optimistic` / `zk` / other) |
| `proofSystem` | `rollup.proof_system` (`fraud` / `zk` / …) |
| `executionVm` | `rollup.execution_vm` (`qledger-v1` = the chain can re-execute) |
| `hasVk` | `rollup.has_verification_key` |
| `sequencing` | `rollup.sequencing` (`based` / other) |
| `da` | `rollup.da_backend` (`native` / other) |
| `privacy` | `rollup.privacy` (`""` / `encapsulated`) |
| `status` | `rollup.status` (`active` / `paused` / `stopped`) |
| `windowSec` | `rollup.challenge_window_sec` |
| `challengeBond` | `rollup.challenge_bond` (uqor) |
| `stake` / `escrow` | `rollup.stake_amount`, `rollup.escrow_balance` |
| `depositPool` | `rollup.deposit_pool` (uqor) → TVS = deposit_pool |
| `members` | `rollup.members` (empty = anyone may post to the inbox) `[ASSUMED]` |
| batches | `batches` rows: `status`, `submitted_time`, `state_root`, `withdrawals_bound` |
| `lastBatchAgeH` | now − max(`submitted_time`) |
| `anchoredShare` | anchored / total over the **last 50 batches**. `anchored` = the batch's `MsgSubmitBatch` carried a non-empty `anchor_signature` (from the `submissions` log, D-17). The newest anchored batch per rollup is then confirmed with a full receipt (6 checks) |
| `receiptValid` | newest anchored batch: `verifySettlementReceipt(...).valid` with 6/6 |
| `creatorPqc` | `/qorechain/pqc/v1/account/{creator}`: registered, possession proven |
| `creatorKem` | `/qorechain/pqc/v1/kem/{creator}` present |
| `challengesUpheld` | count of successful `MsgChallengeBatch` for the rollup |
| `independentChallengers` | distinct challengers whose incident kind is `independent`: challenger ≠ the batch submitter, and the same tx did not also submit that batch (that is a `drill`: operator challenging itself via authz `MsgExec`, `[OBSERVED]` bergwacht-1 batch 8). Kinds: `independent` / `operator` / `drill`; only `independent` counts as watcher evidence |
| `withdrawalsPaid` | count of successful `MsgExecuteWithdrawal` |
| `submitters` | distinct senders of `MsgSubmitBatch` (last 30 days) |

## 1. The six petals
Each petal is `green`, `yellow`, `red` or `none` (not enough data). Each returns `{level, reason (one sentence), inputs, sources[]}`.

### sv: State validation ("Can a wrong state be proven and undone by anyone?")
- **green:** one of:
  - `settlement=optimistic` + `proofSystem=fraud` + `executionVm=qledger-v1` + at least one `independentChallenger` ever;
  - `settlement=zk` + `hasVk=true`.
- **yellow:** `optimistic` + `fraud` + `qledger-v1`, but no independent challenger seen yet. The proof system exists but is unproven in practice.
- **red:** no proof system, `zk` without a verification key, or an execution VM the chain cannot re-execute.

### da: Data availability ("Can anyone rebuild the state?")
- **green:** `da=native` and `privacy=""`. The data is on QoreChain. Note: the chain keeps posted data for about 10 days; Qorescope archives it.
- **yellow:** `da=native` and `privacy=encapsulated` (encrypted data: only members can rebuild).
- **red:** any other DA backend.

### exit: Exit window ("Can users get their money out, and has it been proven?")
- **green:** `windowSec ≥ 3600` and `withdrawalsPaid ≥ 1`.
- **yellow:** `windowSec ≥ 3600` and `withdrawalsPaid = 0` (the path exists but is unproven), or `windowSec < 3600` with withdrawals paid.
- **red:** `windowSec < 3600` and no withdrawal ever paid, or `status=stopped` with `depositPool > 0`.

### seq: Sequencer failure ("Can the operator censor me?")
- **green:** `sequencing=based`. Ordering comes from the QoreChain inbox.
- **yellow:** a centralised sequencer with forced inclusion through the inbox `[ASSUMED: none seen on testnet]`.
- **red:** any other sequencing.

### prop: Proposer failure ("What if the operator stops posting batches?")
- **green:** `status=active`, `lastBatchAgeH ≤ 24`, and (`submitters ≥ 2` or `members` empty).
- **yellow:** `status=active` and `lastBatchAgeH ≤ 168` (7 days).
- **red:** `status ∈ {paused, stopped}`, `lastBatchAgeH > 168`, or no batch ever.

### pq: Post-quantum settlement (Qorescope's own petal: "Is settlement really ML-DSA-87 signed?")
- **green:** `receiptValid` (6/6) and `anchoredShare ≥ 0.9` and `creatorPqc.possessionProven`.
- **yellow:** `receiptValid` and `0 < anchoredShare < 0.9`.
- **red:** no anchor, a receipt that fails, or `anchoredShare = 0`.
- **Note shown, not scored:** "Disclosure key registered" when `creatorKem` is present.

## 2. Track record (shown beside the rosette, not a petal)
- Bad batches proven and slashed (`challengesUpheld`), with time from bad batch to rejection.
- Batch cadence (median gap, last 30 days) and last-batch age.
- Withdrawals paid (count, total QOR).
- Watchers who protected this rollup (links to `/watchers`).

## 3. Stages (one badge per rollup)
| Stage | Requirements (all must hold) |
|---|---|
| **Under review** | nothing to judge yet: no batch ever, or `none` on `sv` or `pq` |
| **Stage 0** | the baseline for any rollup that has settled at least 1 batch. If `da` or `sv` is red, that is listed as a gap, not hidden |
| **Stage 1** | Stage 0 + `sv` green + `pq` green or yellow + `exit` green or yellow + `prop` not red + `challengesUpheld` or `independentChallengers ≥ 1` in the last 30 days |
| **Stage 2** | Stage 1 + all six petals green + `withdrawalsPaid ≥ 1` + no upheld challenge **against this rollup** in the last 7 days |

The UI lists `missingForNext[]` as plain sentences, for example: "Needs: at least one withdrawal paid on chain."

## 4. Score and grade (for sorting, the badge and the MCP)
- Petal points: green 2 · yellow 1 · red 0 · none 0. Score = sum (0–12).
- Grade: **A** 11–12 · **B** 9–10 · **C** 7–8 · **D** 4–6 · **E** 0–3.
- Stopped rollups are capped at **D**. Rollups "Under review" show "—" instead of a grade.

## 5. Evidence labels used on the page
| Label | Meaning | Examples |
|---|---|---|
| VERIFIED | re-checked cryptographically from chain state just now | receipt 6/6, verdict signature |
| CHAIN | read directly from chain state | window, DA, status, deposit pool |
| DERIVED | our arithmetic over chain data | anchored share, last-batch age, watcher counts |
| HEURISTIC | a judgement this method makes | petal colours, stage, grade |

## 6. Limits (also in LIMITS.md)
- Testnet behaviour (drills, faucet money) is not mainnet behaviour.
- Anchored share is measured over the last 50 batches only.
- We cannot see off-chain operator promises, multisigs or upgrade keys. The chain has no rollup upgrade mechanism we can read `[ASSUMED]`.
- Data is at most about 10 minutes old (indexer cadence). GitHub cron can be delayed.

## 7. Test fixtures required (one per behaviour, from live data)
| Fixture rollup | Expected |
|---|---|
| bergwacht-1 | `pq` green or yellow by anchoredShare; `exit` green (withdrawals paid) |
| setoff-1 | `sv` green (14 upheld challenges by independents); appears high in track record |
| quill-ledger-1 | `pq` red (no anchor) |
| augury-oracle | Under review (no batch) |
| a stopped `cloister` zk rollup | `prop` red; grade capped at D |
| wicketgate-pay | `receiptValid` true (batch 1) |
