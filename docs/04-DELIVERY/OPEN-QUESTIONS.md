---
doc: open-questions
status: filled
last_updated: 2026-12-02
---

# OPEN-QUESTIONS (each has an owner and the phase that closes it)

| Q | Question | Closes in | How |
|---|---|---|---|
| Q-01 | ✅ closed: `start_index` + `limit` (≤100), `next_index` 0 = end | — | — |
| Q-02 | ✅ closed (D-17): anchored from submit message `anchor_signature` | — | — |
| Q-03 | Posted-data archive for replay: deferred to P10.3 (payload is in `MsgPostRollupData` txs; archive needed before the chain prunes at about 10 days) | P10.3 | read `MsgPostRollupData.data` from txs |
| Q-04 | ✅ closed: `message.action='/qorechain.rdk.v1.Msg…'` works, also `AND tx.height>=N` and event queries like `rdk_fraud_upheld.rollup_id='x'` | — | — |
| Q-05 | Bytes QoreX `signArbitrary` signs, and its response shape | P5.0 (S1, via qoresign) + P7.0 (S3, real wallet) | spikes |
| Q-06 | ML-DSA-87 `algorithmId` returned by `pqcKeyStatus` | P5.0 | read for the owner (observed 1) |
| Q-07 | `create-qorechain-dapp` non-interactive flag for the foundry template | P0.3 | `--help` |
| Q-08 | Is the owner's QoreX extension account the same as dashboard wallet `qor1z226…`? | P7.0 | the owner opens QoreX; compare addresses |
| Q-09 | `@qorechain/mcp` `createHttpHandler` usable for custom tools? | P8.3 | read d.ts; else MCP SDK |
| Q-10 | What turns the "RDK rollup" feature Verified | — | not claimed unless the agent deposit (P10) happens |
| Q-11 | ✅ closed: names are `KV_REST_API_URL`, `KV_REST_API_TOKEN` (+ `KV_URL`, `REDIS_URL`, `KV_REST_API_READ_ONLY_TOKEN`) | — | — |
| Q-12 | ⚠ **Owner wallet `qor1z226…` has `possessionProven = false`** `[OBSERVED 2 Dec via pqcKeyStatus and REST]` (key registered before proof-of-possession existed). The contract requires `possessionProven`, so this wallet cannot publish a strict verdict. Options: (A) re-register or rotate the key with a proof through QoreX if it supports that; (B) create a fresh QoreX account (registered with proof) and use it as the user account, listed on the project page (up to 5 addresses); (C) weaker policy. **Plan: P7.0 spike tries A, falls back to B; C only with a DECISIONS entry.** | P7.0 | owner opens QoreX; compare |
