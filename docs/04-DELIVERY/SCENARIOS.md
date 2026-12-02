---
doc: scenarios
status: filled
last_updated: 2026-12-02
---

# SCENARIOS (acceptance scenarios; each becomes a test)

| S | Given | When | Then | Test |
|---|---|---|---|---|
| S-01 | indexed DB | GET `/rollups` | all rollups, sorted stage desc then score desc | e2e |
| S-02 | augury-oracle (no batch) | open its page | "Under review", grade "—", prop red | unit + e2e |
| S-03 | quill-ledger-1 (no anchor) | open its page | pq petal red, reason "no anchor" | unit |
| S-04 | bergwacht-1 batch 5 | verify | VALID, 6/6 | e2e (live, in verify-live) |
| S-05 | the same receipt with one nibble changed | verify | NOT VALID; `batchStateRoot` or `anchorOnChain` false | unit + e2e |
| S-06 | an unanchored batch | verify | 422 `no-anchor`, plain message | api |
| S-07 | a valid draft + signature + fee | publish | `VerdictPublished`; feed shows it | live (P7) |
| S-08 | a signature over a changed text | contract | `Refused(BadSignature)` | forge |
| S-09 | a signer without possession proof | contract | `Refused(PossessionNotProven)` | forge |
| S-10 | a reused fee tx hash | POST fee | 409 `fee-reused` | api |
| S-11 | 21 receipt verifies in 1 min from one IP | GET receipts | 21st → 429 + Retry-After | api |
| S-12 | indexer last run 45 min ago | any page | stale banner | e2e |
| S-13 | a signed-in user stars 2 rollups | reload | both in `/watchlist` | e2e (mock wallet) |
| S-14 | MCP `get_rollup_risk bergwacht-1` | call | stage, petals, reasons | api |
