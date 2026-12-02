---
doc: session-log
status: empty
last_updated: 
---

# SESSION-LOG

## 2026-12-02 20:30 IST: build session 2 (leftovers, P4 to P6)
- Leftovers closed: schema-parsing tests, posted-data archive (30k+ rows, resumable), indexer made resumable with keepalive and self-chaining, 18 tables.
- P4: app shell, board, rollup page, read API with Upstash rate limits, shared UI parts; axe and Impeccable clean.
- P5: publisher key + KEM key registered, unscoped then scoped EVM windows, Attestations deployed and verified a real ML-DSA-87 signature on chain (E-07 to E-12). Contract bug found by tests (unregistered-account reply length) and fixed.
- P6: receipts API (cache, honest errors, huge-layer handling), verify page with tamper, paste and download; 15+ browser tests.
- Found and fixed: float rounding in formatQor; Date.now during prerender; effect-time setState lint errors.
- Open: Q-12 (owner wallet possession not proven). Next: P7 (needs the owner for two QoreX popups).

## 2026-12-02 19:15 IST: build session 1 (P0 to P3)
- P0: monorepo, NiryatIQ shell, contracts via create-qorechain-dapp (foundry), CI, Vercel + env, GitHub secrets.
- P1: Neon schema (migrations), throttled chain reader, tx extractors, indexer + backfill, GitHub Actions cron. Learned: tx search by `message.action`, `AND tx.height>=N`, event queries; submissions log; incident kinds (a same-tx submit+challenge is a drill); RDK receipts fetch the whole anchor history, so a latest-anchor client is used and large layers report honestly.
- P2: rating engine m1 (104 tests incl. frozen live data), stages spread 14/10/2/1.
- P3: landing ported with live data; /method and /developers; axe 0 issues, Impeccable clean.
- Open: Q-12 (owner wallet possession not proven). Next: P4 (Lane A) and P5 (Lane B).

## 2026-12-02 18:00 IST: docs session
- Analysed past doc sets, templates, design skills, plugin lists; adopted the context kit + the Turnstile doc split.
- Created Neon project, Vercel project, GitHub repo, publisher account (100 QOR funded by the owner).
- Wrote the full notebook: CANON, SYSTEM-ARCHITECTURE, BUILD-PLAN, METHOD, DATA-MODEL, API, INTEGRATIONS, THREAT-MODEL, DESIGN-SYSTEM, TRD, PRD, WORKFLOWS, decisions/questions/scenarios, BUILD-PROMPT.
- Next: P0 (BUILD-PROMPT with `Phases: P0–P2`). Blocked item: H-1 Upstash terms.
