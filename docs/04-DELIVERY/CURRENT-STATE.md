---
doc: current-state
status: filled
last_updated: 2026-12-02
---

# CURRENT-STATE (what is real, fixture, mocked or broken)

As of Thu 3 Dec 2026, about 01:00 IST. **P0 to P9 are deployed and verified on production (E-14, E-20).** Real QoreX evidence: a hybrid transaction the chain verified (E-21) and sign-in plus watchlist (E-22). **A real verdict signed and paid with the QoreX extension is published on chain (E-27, E-28).** Nothing is owed by the owner except the video and the project-page submission.

| Area | State |
|---|---|
| Repo, CI | ✅ github.com/Abhishek222983101/qorescope; CI: typecheck, lint, tests (core 156, web 44, db, worker, contracts 27), build, client-bundle secret scan |
| Vercel | ✅ https://qorescope.vercel.app; Git connected; env includes the contract address |
| Neon | ✅ 18 tables + `current_ratings` view, filled by the indexer; `posted_data` holds 30k+ archived inbox posts |
| Redis (Upstash) | ✅ rate limits and a 10-minute receipt cache, in use |
| Indexer | ✅ real, resumable, every 10 minutes. The workflow now re-queues itself because GitHub had not started the cron (D-23); the cron stays as backup |
| Rating engine m1 | ✅ real |
| Pages | ✅ `/`, `/rollups`, `/rollups/[id]` (stars, badge), `/verify` (verdict stepper), `/verdicts`, `/watchers`, `/watchlist`, `/method`, `/developers` |
| API | ✅ rollups, rollup, batches, history, incidents, watchers, stats, health, receipts GET and POST, verdicts (feed, one, draft, signature, fee), badge, MCP (5 tools), OpenAPI, auth (nonce, verify, logout, me), watchlist (list, put, delete, seen), `/api/internal/revalidate` |
| Telegram alerts | ✅ `@qorescope_alerts_bot` live: link flow, webhook, `/list`, `/stop`, sender in the indexer run; confirmed with a real chat (E-25). Alerts are at most ~10 min late and only for events after connecting |
| Proof page | ✅ `/proof` re-reads 8 on-chain claims on every build and maps them to the judging rubric; `pnpm verify` does the same from a terminal (13 checks); `verify-live.yml` runs it daily |
| Re-execution | ✅ `pnpm replay` replays qledger-v1 rollups of up to 100 batches from an empty ledger and compares both roots with the chain's; results in table `replays`, shown on rollup pages, `/proof` and `/api/v1/rollups/{id}/replay`. ⚠ not for large or pruned rollups (shown as "can't replay", D-36) |
| Security | ✅ CSP and hardening headers (D-35), same-origin checks, single-use nonces, no secrets in the client bundle; documented in `docs/THREAT_MODEL.md` |
| Verdict flow | 🟡 **Real**: server, relayer, contract, fee check, on-chain publish (E-16, E-17). **Not yet done with the real QoreX extension**: the test used a stand-in wallet with the publisher's keys, so the extension's actual response shapes are unconfirmed (docs-derived) |
| Sign-in + watchlist | 🟡 real server and database; tested with the stand-in wallet; real QoreX popup pending |
| Known limits | The owner wallet `qor1z226…` cannot publish (possession not proven, Q-12); the app tells a user this before charging. The relayer's scoped EVM window is renewed automatically (up to 100 txs per window); the daily relay cap is 40 |
| Verify | ✅ real: rebuilds the receipt, six RDK checks against live chain state, tamper, paste, download; honest messages for never-anchored, rejected and huge-layer cases |
| Publisher account | ✅ funded; key and KEM key registered; scoped window live until about 3 Dec 20:00 IST (re-opened by the relayer in P7); balance about 99.4 QOR |
| Contract | ✅ `Attestations` at `0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798`; real end-to-end self-test passed (E-12) |
| Owner wallet | ⚠ key registered but **possession not proven** (Q-12): decides how P7 proceeds |
| Verdict flow with QoreX | ⬜ P7: needs the owner for two popups |

## Known caveats
- Unknown rollup ids render the 404 page with HTTP 200 (the page streams); it carries `noindex`. The API returns a true 404.
- Older batches of very large rollups (`sealed-scouts-1`) cannot be re-verified live (D-24); the UI says so and offers the newest batch.
- The e2e suite (`pnpm --filter @qorescope/web e2e`) reads the real chain, so it is not part of per-push CI. It runs against production daily and on demand (`e2e-production.yml`).
- `components/ui/*` and `pipeline-hero.tsx` keep their 21st.dev internals (one `aria-label` change and optional label props on the bento).
