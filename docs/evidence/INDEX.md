# Evidence index (E-xx)

Every claim in PROOF.md traces to a row here. Chain transactions go in `proof.json` (from P5 on).

| E | Claim | Evidence | Date |
|---|---|---|---|
| E-01 | The app deploys and serves | https://qorescope.vercel.app returns 200 (Vercel project `qorescope`, root `apps/web`); CI green on every push | 2 Dec |
| E-02 | The indexer holds the chain's rollup activity | Neon `qorescope`: 27 rollups, 4,589 batches, 4,638 submissions, 50 incidents, 539 withdrawals, 503 deposits, 26 anchors, 26 valid receipts, 12 watchers (backfill from block 0 took 230 s; an incremental run 58 s with 74 requests) | 2 Dec |
| E-03 | The indexer runs on a schedule in CI | GitHub Actions `indexer` workflow, run 46882713645 (workflow_dispatch) succeeded in 39 s; cron `*/10 * * * *` | 2 Dec |
| E-04 | Ratings spread across stages and match known behaviour | `current_ratings`: 14 Stage 0, 10 Stage 1, 2 Stage 2, 1 under review. bergwacht-1 pq yellow (5 of 9 anchored); quill-ledger-1 pq red (never anchored); augury-oracle under review (no batch); stopped zk rollups capped at D. 104 unit and live-data tests | 2 Dec |
| E-05 | The landing, method and developers pages meet the quality bar | `docs/screens/p3/*` (light and dark, 1280 and 390 px); axe 0 serious/critical on 16 route/theme/width combinations; Impeccable detect clean on all three pages | 2 Dec |
| E-R1 | Two reference receipts verify 6 of 6 against live chain state | RDK 0.9.0: bergwacht-1 batch 5 and wicketgate-pay batch 1, recorded in `packages/core/fixtures/receipt-*.json` | 2 Dec |
