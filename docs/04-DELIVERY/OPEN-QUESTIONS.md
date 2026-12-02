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
| Q-03 | ✅ closed: archive built in P1 (D-22); replay itself stays P10.3 | — | — |
| Q-04 | ✅ closed: `message.action='/qorechain.rdk.v1.Msg…'` works, also `AND tx.height>=N` and event queries like `rdk_fraud_upheld.rollup_id='x'` | — | — |
| Q-05 | Bytes signed: ✅ closed for QoreSign (S1, D-19). **Still open:** what QoreX's `signArbitrary` returns (field names, encoding) | P7.0 (S3) | real wallet |
| Q-06 | ✅ closed: `algorithmId` is 1 for ML-DSA-87 (read live) | — | — |
| Q-07 | ✅ closed: `npx create-qorechain-dapp contracts --template foundry --network testnet --package-manager pnpm --yes --no-install` | — | — |
| Q-08 | Is the owner's QoreX extension account the same as dashboard wallet `qor1z226…`? | P7.0 | the owner opens QoreX; compare addresses |
| Q-09 | `@qorechain/mcp` `createHttpHandler` usable for custom tools? | P8.3 | read d.ts; else MCP SDK |
| Q-10 | What turns the "RDK rollup" feature Verified | — | not claimed unless the agent deposit (P10) happens |
| Q-11 | ✅ closed: names are `KV_REST_API_URL`, `KV_REST_API_TOKEN` (+ `KV_URL`, `REDIS_URL`, `KV_REST_API_READ_ONLY_TOKEN`) | — | — |
| Q-12 | ✅ **Resolved 3 Dec**: option B worked. A fresh QoreX account (`qor12wdah9zy…`) registered its key from the verdict form and published a verdict (E-27, E-28). The owner's original wallet still cannot publish (possession not proven); the app says so before charging. Original text: ⚠ **Owner wallet `qor1z226…` has `possessionProven = false`** `[OBSERVED 2 Dec via pqcKeyStatus and REST]` (key registered before proof-of-possession existed). The contract requires `possessionProven`, so this wallet cannot publish a strict verdict. Options: (A) re-register or rotate the key with a proof through QoreX if it supports that; (B) create a fresh QoreX account (registered with proof) and use it as the user account, listed on the project page (up to 5 addresses); (C) weaker policy. **Plan: P7.0 spike tries A, falls back to B; C only with a DECISIONS entry.** `[OBSERVED 2 Dec]` the app now refuses this wallet before any charge with a plain explanation (`possession-not-proven`), so it is safe to leave open until the owner tries A in QoreX. | P7.0 | owner opens QoreX; compare |
