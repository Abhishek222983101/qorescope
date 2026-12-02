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
| E-06 | The board and rollup pages read the database and carry sources | `/rollups` (27 rollups, sortable, filterable, search, cards on phones) and `/rollups/{id}` (rosette, funds-at-risk, six petal panels with sources, stage checklist, liveness chart, fraud record, paginated batches); read API under `/api/v1/*` with RFC 9457 errors and Upstash rate limits; 44 web tests; axe 0 serious on 32 route/theme/width combinations; Impeccable clean | 2 Dec |
| E-07 | The publisher's ML-DSA-87 key is registered with proof of possession | tx `CA51DFD19AE4788BEC068595F0BE6B167847355EB6550C7F0D32249EAB38E6FE`; the account then reads `possession_proven: true` (REST and the `pqcKeyStatus` precompile) | 2 Dec |
| E-08 | The publisher's ML-KEM-1024 key is registered | tx `0C2A793E3443F1AA30287D2B0A9AD0B2E9867087C99A0AB1D54519F2C6ECA6F5` | 2 Dec |
| E-09 | Attestations is deployed and carries the precompile addresses | `0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798`, block 11,149,628, deploy tx `0xfaf139236e65c7c2ecf9c719760282afaabfd8e154cabe922f6d72ddadf676c1`; runtime code (5,797 bytes) contains `…0a01` and `…0a02`; 27 Foundry tests (24 ours) | 2 Dec |
| E-10 | Unscoped EVM window (to deploy) | tx `A5D732697F69CEF710DEE27BC2917613C11DC64E3E4F5DE082CAE1440DCE3EC7` | 2 Dec |
| E-11 | EVM window scoped to the contract | tx `8CEC735075DC3DC8DC898B6FA32FC441C5C9446969CE93DAA0F871CE42695063` (allowed target = the contract, 100 txs, 17,280 blocks) | 2 Dec |
| E-12 | A real post-quantum signature is verified on chain | publisher signed a VALID verdict about bergwacht-1 batch 5 with its ML-DSA-87 key; the contract's `textOf` equalled the TypeScript text; `publish` succeeded (EVM tx `0x363beed7740ffec14141b8a5bcaf5ead2ccdd4020f087266b7640c8d03e11c82`, block 11,149,687, gas 408,135); one flipped signature byte, a changed batch and a flipped verdict were each refused `BadSignature`, a wrong nonce `BadNonce`, a second verdict for the batch `AlreadyPublished`. Check: `cast receipt 0x363b… --rpc-url https://evm-testnet.qore.host` | 2 Dec |
| E-13 | Receipt verification and tamper work through the product | `docs/evidence/receipts/`: bergwacht-1 batch 5 and wicketgate-pay batch 1 verify 6 of 6; the same receipt with one digit of the state root changed fails 5 of 6 with the chain's own reason; 15 browser tests cover the judge path, errors and phones; screenshots in `docs/screens/p6/` | 2 Dec |
