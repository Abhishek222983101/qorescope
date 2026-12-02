---
doc: api
status: filled
last_updated: 2026-12-02
---

# API: Qorescope HTTP surface (`apps/web/src/app/api`)

**Conventions**
- JSON with camelCase keys. Amounts are strings in uqor plus a `qor` decimal string.
- Errors are **RFC 9457** `application/problem+json`: `{type, title, status, detail, instance}`. `type` = `https://qorescope.vercel.app/problems/<slug>`.
- All inputs are validated with zod. Unknown query params are ignored and unknown body fields are rejected.
- Every route sets `export const runtime = "nodejs"`.
- An OpenAPI 3.1 document is served at `/api/openapi.json`, generated from the zod schemas (`zod-openapi`).

## 1. Public read (no auth)
| Method | Path | Returns | Cache |
|---|---|---|---|
| GET | `/api/v1/rollups` | `{asOf, methodVersion, rollups:[{id, status, settlement, stage, grade, score, petals{sv..pq:level}, tvsUqor, batches, anchoredShare, lastBatchAt, incidents, withdrawalsPaid}]}` | `s-maxage=60, swr=300` |
| GET | `/api/v1/rollups/{id}` | full detail: rollup, rating (petals with reasons and sources), stage + missingForNext, track, latestReceipt | 60/300 |
| GET | `/api/v1/rollups/{id}/batches?cursor=&limit=50` | `{items, nextCursor}` | 60/300 |
| GET | `/api/v1/rollups/{id}/history` | rating rows | 300/600 |
| GET | `/api/v1/incidents?rollup=&limit=50&cursor=` | incidents | 60/300 |
| GET | `/api/v1/watchers` | leaderboard | 300/600 |
| GET | `/api/v1/verdicts?rollup=&cursor=` | published verdicts with evm + fee tx links | 30/120 |
| GET | `/api/v1/stats` | landing counters | 60/300 |
| GET | `/api/v1/method` | METHOD m1 as JSON (rules + thresholds) | 3600 |
| GET | `/api/health` | `{ok, lastIndexedAt, ageSec, lastRun}` | no-store |
| GET | `/api/badge/{id}` | SVG `Qorescope · Stage 1 · B`; `?style=flat|plain` | 300/3600 |
| GET | `/api/openapi.json` | OpenAPI | 3600 |

## 2. Live checks (rate-limited, hit the chain)
| Method | Path | Body / result | Limit |
|---|---|---|---|
| GET | `/api/v1/receipts/{id}/{batch}` | build + verify: `{receipt, receiptHash, valid, mode, checks{rollupLayerBinding,batchStateRoot,anchorOnChain,creatorAuthority,pqcSignature,chainBinding}, checkedAt, cached}`; `?fresh=1` skips the cache | 20/min/IP; `fresh` 5/min/IP |
| POST | `/api/v1/receipts/verify` | body `{receipt}` (≤ 64 KB) → same check shape; used by tamper and paste | 10/min/IP |
| POST | `/api/v1/replay/{id}/{batch}` (stretch) | `{result: canonical|fraud|data_unavailable, detail}` | 5/min/IP |

Errors:
- `no-anchor` (422) when the RDK throws "no anchor commits batch N";
- `upstream-rate-limited` (503 + Retry-After) on a chain 429;
- `bad-receipt` (400) on a zod failure.

## 3. Verdict flow (state machine in SYSTEM-ARCHITECTURE §7.6)
| Method | Path | Body → result | Limit |
|---|---|---|---|
| POST | `/api/v1/verdicts/draft` | `{rollupId, batch, address}` → `{draftId, text, expiresAt, feeUqor, feeTo, memo}`. Server re-verifies the receipt live; verdict = VALID if `valid` else INVALID; reads `nonces(signer)` | 5/min/address, 10/min/IP |
| POST | `/api/v1/verdicts/{id}/signature` | `{signature, pubKey}` (hex or base64) → `{ok}`; `verifyMessageWithChain` must pass and pubKey must equal the registered key | 10/min/IP |
| POST | `/api/v1/verdicts/{id}/fee` | `{txHash}` → `{status:"published", evmTxHash, onchainId}` or a problem (`fee-not-found`, `fee-wrong-amount`, `fee-memo-mismatch`, `fee-reused`, `relay-paused`, `refused:<Code>`) | 3/min/address; global `RELAY_DAILY_CAP`/day |
| GET | `/api/v1/verdicts/{id}` | draft status (for polling) | 60/min/IP |

Fee check:
- `tx_response.code == 0`;
- one `MsgSend` from `signer_qor` to the publisher, `amount ≥ PUBLISH_FEE_UQOR` uqor;
- `memo == "qorescope:v1:<draftId>"`;
- the hash is not used by another verdict;
- block time ≥ draft `created_at`.

## 4. Auth and watchlist
| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/nonce` | `{address}` → `{message}` (SIWQ v1 text via `createSiwqMessage`); 10/min/IP |
| POST | `/api/auth/verify` | `{message, signature, pubKey}` → sets `qs_session`; 10/min/IP |
| POST | `/api/auth/logout` | clears the cookie |
| GET | `/api/auth/me` | `{address}` or 401 |
| GET | `/api/v1/watchlist` | session required |
| PUT / DELETE | `/api/v1/watchlist/{rollupId}` | session required; max 50 per user; same-origin check |
| GET | `/api/v1/feed` | Atom feed of rating changes and upheld fraud challenges | 120/min/IP |
| GET / DELETE | `/api/v1/telegram` | alerts status / turn off (session) | 60/min |
| POST | `/api/v1/telegram/link` | single-use link that connects a Telegram chat to the signed-in address (session) | 10/min |
| POST | `/api/v1/watchlist/seen` | session required; clears the changed-since-last-visit flags |

## 5. MCP and internal
| Method | Path | Notes |
|---|---|---|
| POST/GET | `/api/mcp` | MCP Streamable HTTP; tools in SYSTEM-ARCHITECTURE §8.8; 30/min/IP |
| POST | `/api/internal/revalidate` | `Authorization: Bearer $CRON_SECRET`; body `{tags:[...]}` |

## 6. Rate-limit implementation
`src/lib/ratelimit.ts`:
- `@upstash/ratelimit` `slidingWindow(n, "1 m")`, keyed by `<route>:<ip>` or `<route>:<address>`.
- IP from `x-forwarded-for` (first value) on Vercel.
- Without KV env, it falls back to an in-memory map (dev only; logs a warning).
- Responses include the `RateLimit-Limit`, `RateLimit-Remaining` and `Retry-After` headers.
