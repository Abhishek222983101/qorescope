---
doc: open-questions
status: filled
last_updated: 2026-12-02
---

# OPEN-QUESTIONS (each has an owner and the phase that closes it)

| Q | Question | Closes in | How |
|---|---|---|---|
| Q-01 | Batches pagination query param for `/rdk/v1/batches/{id}` | P1.2 | read RDK `listBatches` source in `dist/index.js` |
| Q-02 | Cheapest reliable "anchored?" per batch (anchors endpoint size limits) | P1.4 | try `buildSettlementReceipt` for the last 50 batches; time it |
| Q-03 | Exact posted_data / inbox REST shape for archiving | P1.4 | RDK `fetchQledgerEntries` source |
| Q-04 | Exact RDK type URLs for tx search (`MsgChallengeBatch`, `MsgExecuteWithdrawal`, `MsgDepositToRollup`, `MsgSubmitBatch`) | P1.2 | grep `typeUrl` in the RDK dist |
| Q-05 | Bytes QoreX `signArbitrary` signs, and its response shape | P5.0 (S1, via qoresign) + P7.0 (S3, real wallet) | spikes |
| Q-06 | ML-DSA-87 `algorithmId` returned by `pqcKeyStatus` | P5.0 | read for the owner (observed 1) |
| Q-07 | `create-qorechain-dapp` non-interactive flag for the foundry template | P0.3 | `--help` |
| Q-08 | Is the owner's QoreX extension account the same as dashboard wallet `qor1z226…`? | P7.0 | the owner opens QoreX; compare addresses |
| Q-09 | `@qorechain/mcp` `createHttpHandler` usable for custom tools? | P8.3 | read d.ts; else MCP SDK |
| Q-10 | What turns the "RDK rollup" feature Verified | — | not claimed unless the agent deposit (P10) happens |
| Q-11 | ✅ closed: names are `KV_REST_API_URL`, `KV_REST_API_TOKEN` (+ `KV_URL`, `REDIS_URL`, `KV_REST_API_READ_ONLY_TOKEN`) | — | — |
