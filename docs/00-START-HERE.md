---
doc: start-here
status: filled
last_updated: 2026-12-02
---

# START HERE: Qorescope

**What:** the independent risk monitor for QoreChain rollups. Stages + a 6-petal risk rosette per rollup, one-click verification of ML-DSA-87 settlement receipts (with a tamper demo), and post-quantum signed verdicts checked on chain by `pqcVerify`.

**Track:** Quantum Pass, Build Before Q-Day. **Deadline:** submit by Thu 3 Dec 04:30 IST (hard limit 05:29 IST = 2 Dec 23:59 UTC); first save by Wed 23:00 IST.

## Status
| Phase | State |
|---|---|
| Docs | ✅ |
| P0 scaffold | ✅ |
| P1 data | ✅ |
| P2 rating | ✅ |
| P3 landing | ✅ |
| P4 board + rollup page | ✅ |
| P5 contract + accounts | ✅ |
| P6 verify | ✅ |
| P7 verdict flow | 🟡 built, tested end to end with a stand-in wallet; real QoreX run pending |
| P8 watchers / API / badge / MCP | ✅ |
| P9 sign-in | 🟡 built, tested with a stand-in wallet; real QoreX popup pending |
| P10 stretch | ⬜ |
| P11 proof + docs | ⬜ |
| P12 video + submit | ⬜ |

## Reading order (read only what the task needs)
1. `docs/BUILD-PROMPT.md`: the session prompt and loop.
2. `04-DELIVERY/BUILD-PLAN.md`: the **current phase only**.
3. `03-SYSTEM/CANON.md`: every name, address, env var. **Always.**
4. `03-SYSTEM/SYSTEM-ARCHITECTURE.md`: the module you are on (§8) + diagrams (§7).
5. As needed:
   - `METHOD.md` (rating engine)
   - `DATA-MODEL.md` (tables)
   - `API.md` (routes)
   - `INTEGRATIONS.md` (any chain call)
   - `THREAT-MODEL.md` (security)
   - `DESIGN-SYSTEM.md` (any UI)
   - `TRD.md` (versions, NFRs)
6. Product context: `02-PRODUCT/PRD.md`, `WORKFLOWS.md`. Plain-words: `04-DELIVERY/OVERVIEW.md`.

## Hard rules
- Never print, log or commit a mnemonic or key. Keys live in `$QS_KEYS_DIR` (0600) and in Vercel/GitHub secrets only.
- The owner's wallet (`qor1z226…fkhvuh`) is signed only by the owner, in QoreX.
- No paid API calls. Chain gas comes from the publisher's 100 QOR; log every spend over 1 QOR in CURRENT-STATE.
- No other team's code. No other tracks or projects in this repo. Pushed docs cite public URLs only.
- Local Node → `*.qore.host` needs `NODE_OPTIONS="--dns-result-order=ipv4first --no-network-family-autoselection"`.
