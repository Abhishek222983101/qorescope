---
doc: current-state
status: filled
last_updated: 2026-12-02
---

# CURRENT-STATE (what is real, fixture, mocked or broken)

As of Wed 2 Dec 2026, about 19:15 IST. P0 to P3 done.

| Area | State |
|---|---|
| Repo, CI | ✅ github.com/Abhishek222983101/qorescope; CI runs typecheck, lint, 107 tests, forge test, build, client-bundle secret scan |
| Vercel | ✅ https://qorescope.vercel.app live (landing, /method, /developers); Git connected, deploys on push; env vars set |
| Neon | ✅ 17 tables + `submissions` log + `current_ratings` view; filled by the indexer (see evidence E-02) |
| Redis (Upstash) | ✅ connected (`KV_REST_API_*`); not used by code yet (rate limits arrive with the API in P4.5/P6) |
| Indexer | ✅ real: rollups, batches, submissions, challenges, withdrawals, deposits, anchors, creator key status, receipts, ratings; GitHub Actions every 10 min. Not yet: posted-data archive (P10.3) |
| Rating engine m1 | ✅ real, 104 tests including frozen live data |
| Landing | ✅ NiryatIQ shell with Qorescope content; hero examples, counters, liveness chart and preview cards read live data |
| `/method`, `/developers` | ✅ real. `/developers` lists API routes with status "building" until each ships |
| App pages (`/rollups`, `/rollups/[id]`, `/verify`, `/verdicts`, `/watchers`, `/watchlist`) | ⬜ links exist, pages return 404 until P4 to P9 |
| `/api/*` | ⬜ none yet (`/api/internal/revalidate` is called by the indexer and will 404 until P4.5; the site refreshes itself every minute meanwhile) |
| Publisher account | ✅ funded 100 QOR; ⬜ PQC key not registered (P5) |
| Owner wallet | ⚠ key registered but **possession not proven** (Q-12) |
| Contract | ⬜ (`contracts/` holds the create-qorechain-dapp foundry template: Counter) |

## Known caveats
- AppShell (`components/app/AppShell.tsx`) still carries NiryatIQ navigation until P4.1.
- `components/ui/*` and `pipeline-hero.tsx` keep their 21st.dev internals. Three small, deliberate edits were made for accessibility and wording: an `aria-label` in the hero's preset button, and optional label props in `ink-orbit-features.tsx` (idle label, tail label, tooltip label).
- Older batches of very large rollups (`sealed-scouts-1`) cannot be re-verified live: the chain's anchor history for them is too large. Only the newest anchored batch is checked there (LIMITS).
