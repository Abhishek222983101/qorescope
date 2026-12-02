---
doc: integrations
status: filled
last_updated: 2026-12-02
---

# INTEGRATIONS: every external call, verified against installed types (2 Dec 2026)

**Rule:** before using any function not listed here, open `node_modules/@qorechain/<pkg>/dist/index.d.ts` (`@qorechain/pqc` uses `src/index.d.ts`), confirm the signature, then add a row here. Context7 may not know these packages, so the type files are the truth.

Pin exact versions (no caret):

| Package | Version |
|---|---|
| `@qorechain/rdk` | `0.9.0` |
| `@qorechain/sdk` | `0.14.0` |
| `@qorechain/evm` | `0.14.0` |
| `@qorechain/pqc` | `0.2.3` |
| `@qorechain/qoresign` | `0.2.0` |
| `@qorechain/qoreseal` | `0.1.0` |
| `@qorechain/qorex-types` | `0.1.0` |
| `@qorechain/qorex-wallet-mock` | `0.1.0` (dev) |
| `@qorechain/mcp` | `0.1.1` |
| `@qorechain/qorescan` | `0.1.0` (dev, CI) |
| `@qorechain/wallet-adapter` | `0.6.0` (scripts: wallet generation only) |
| `viem` | `^2` |

## 1. Chain REST (read; via `packages/core/rest.ts`)
| Path | Use | Notes |
|---|---|---|
| `/qorechain/rdk/v1/rollups` | list | |
| `/qorechain/rdk/v1/rollup/{id}` | detail | fields `[OBSERVED]`: rollup_id, creator, profile, settlement_mode, da_backend, vm_type, status, stake_amount, layer_id, created_height, escrow_balance, challenge_window_sec, challenge_bond, proof_system, has_verification_key, sequencing, execution_vm, privacy, members, deposit_pool |
| `/qorechain/rdk/v1/batches/{id}?…` | batches | `{batches, next_index}`, max 50 per page; follow `next_index` until "0"/absent. Batch fields `[OBSERVED]`: batch_index, state_root, prev_state_root, tx_count, data_hash, proof_type, status, submitted_at (height), finalized_at (height), withdrawals_root, submitted_time (unix), withdrawals_bound, inbox_start, inbox_end, withdrawals_root_reduced. 🧪 Q-01: the pagination query param name (try `pagination.key` / `from_index`; read the RDK `listBatches` source) |
| `/qorechain/rdk/v1/batch/{id}/{n}` | one batch | |
| `/qorechain/rdk/v1/params` | module params | |
| `/qorechain/rdk/v1/posted_data/...`, `/inbox/...` | archive | 🧪 Q-03: exact shape; RDK `fetchQledgerEntries(rest,{chainId,rollupId,from,to,accFrom})` reads entries |
| `/qorechain/multilayer/v1/anchor/{layer}` | latest anchor | |
| `/qorechain/multilayer/v1/anchors/{layer}` | all anchors | breaks for huge layers (about 17 MB); avoid, use receipts per batch |
| `/qorechain/pqc/v1/account/{qor1}` | PQC key status | |
| `/qorechain/pqc/v1/kem/{qor1}` | KEM key | 404 = none |
| `/qorechain/abstractaccount/v1/config` | AA enabled | true on diana |
| `/qorechain/abstractaccount/v1/auth_nonce/{addr}/{pubkey_hex}` | agent nonce | P10 |
| `/cosmos/tx/v1beta1/txs?query=message.action%3D%27/<typeUrl>%27&order_by=ORDER_BY_ASC&pagination.limit=100&pagination.offset=N` | tx search | 🧪 Q-04: confirm the RDK type URLs (`/qorechain.rdk.v1.MsgChallengeBatch` etc.) by reading `createRdkRegistry()` type URLs in the RDK dist |
| `/cosmos/tx/v1beta1/txs/{hash}` | fee tx check | `tx_response.code`, `tx.body.messages`, `tx.body.memo`, `tx_response.timestamp` |
| `/cosmos/bank/v1beta1/balances/{addr}/by_denom?denom=uqor` | publisher balance | |

## 2. `@qorechain/rdk` 0.9.0
| Call | Signature `[OBSERVED in d.ts]` | Where |
|---|---|---|
| `createRdkClient(options?)` | `→ RdkClient`; use `{network: "testnet"}` `[OBSERVED working 2 Dec]` | `src/lib/chain.ts`, worker |
| `buildSettlementReceipt(client, rollupId, batchIndex)` | `→ Promise<SettlementReceipt>`; throws "no anchor commits batch N" | receipts |
| `verifySettlementReceipt(receipt, {client})` | `→ Promise<ReceiptVerification>` = `{valid, mode:"chain"|"signature-only", checks:{rollupLayerBinding, batchStateRoot, anchorOnChain, creatorAuthority, pqcSignature, chainBinding}}`. **Always pass `client`**; without it the mode is signature-only and `valid` is false | receipts |
| `SettlementReceipt` | `{version, chainId?, rollupId, layerId, batchIndex, creator, algorithm, stateRoot, layerHeight, validatorSetHash, mainChainHeight, anchoredAt, pqcSignature, batchStateRoot, transactionCount?, compressedStateProof?}` | receipt.ts |
| `fetchQledgerEntries(rest, {chainId, rollupId, from, to, accFrom})` | `→ QledgerEntry[]` (`{height, poster, payload}`) | archive, replay (stretch) |
| `executeQledger({chainId, rollupId}, state, entries)` | `→ QledgerResult` | replay (stretch) |
| `QledgerLedger` | full in-memory state; `root()` | replay (stretch) |
| `checkQledgerFraud(env, claim, proof)` | `→ boolean` | replay (stretch) |
| **Do not use** | `transitionRootValidator` (reported buggy), `watchBatches` (polling loop; we index instead) | |

## 3. `@qorechain/sdk` 0.14.0 (scripts + relayer)
| Call | Use |
|---|---|
| `TxClient.connect(opts)` → `TxClient` (hybrid when a `pqcKeypair` is present) | publisher, agent |
| `ensurePqcRegistered(tx, {pqcKeypair, ecdsaPubkey, keyType, proofOfPossession})` / `buildRegisterPqcKeyMsg(sender, opts)` | F2: register the publisher key (`MsgRegisterPQCKeyV2`) |
| `isPqcRegistered(source, address)` | preflight |
| `linkAuthenticatorMsgs({owner, scheme, pubkey, permissions, expiryUnix, possessionProof, spendingRules, chainId})` → messages in one tx | F7: agent (P10) |
| `executeEvmMsg(input)` | agent's `MsgExecuteEVM` (P10) |
| `fetchSpendingRules`, `fetchAuthenticators` | agent preflight + UI display |
| 🧪 exact `TxConnectOptions` fields | read `sdk/dist/index.d.ts` near `declare class TxClient` (line about 1665) before P5 |

## 4. `@qorechain/evm` 0.14.0
| Call | Use |
|---|---|
| `createEvmClient`, `qorechainTestnet` (viem chain) | relayer + reads |
| `pqcKeyStatus`, `pqcVerify`, `PRECOMPILE_ADDRESSES`, `IQORE_PQC_ABI` | read helpers + ABI in tests |
| `openEvmWindowMessage(params)`, `checkOpenEvmWindowParams`, `evmWindowStatus`, `evmWindowCost`, `MAX_EVM_WINDOW_BLOCKS/TXS/TARGETS` | F3: windows (unscoped to deploy, then scoped to `Attestations`) |
| `deployContract`, `writeContract`, `decodeEvmError` | deploy + publish |

## 5. `@qorechain/pqc` 0.2.3
SHAKE-256 for `receiptHash`, plus ML-DSA-87 keygen/sign for contract test vectors. 🧪 confirm export names in `src/index.d.ts` (P1).

## 6. `@qorechain/qoresign` 0.2.0
| Call | Use |
|---|---|
| `createSiwqMessage(fields)`, `parseSiwqMessage` | sign-in text |
| `signMessage` / `messagePqSignBytes` / `MESSAGE_PQ_DOMAIN` | spike S1: confirm the msg-v1 byte layout; agent verdict signing |
| `verifyMessageWithChain` (from `@qorechain/qoresign/network`) | server verification of verdict + sign-in signatures against the on-chain key |
| `verifySiwqWithChain` | 🧪 S4: try it if QoreX turns out to produce SIWQ pq-domain signatures |

## 7. `@qorechain/qoreseal` 0.1.0
`buildRegisterKemKeyMessage` (F6), `generateSealKeys` / `sealKeysFromSeed`, `seal({mode:"mlkem", recipients:[{mlkemPublicKey}]})`, `envelopeToText`, `open`.

## 8. QoreX (browser; `@qorechain/qorex-types` 0.1.0)
| Call | Notes |
|---|---|
| `isQorexInstalled()`, `getQorexNative()`, `hasCapability`, `QOREX_DOWNLOAD_URLS`, `QOREX_NOT_INSTALLED_MESSAGE` | detection and "install QoreX" fallback |
| `window.qorex.native.enable("qorechain-diana")` | connect. **A dApp cannot switch the wallet's network**: show "switch QoreX to testnet (Developer mode)" help when the chain is wrong |
| `getKey("qorechain-diana")` | `{bech32Address, pubKey, …}` 🧪 S3 confirm field names |
| `signArbitrary("qorechain-diana", address, text)` | ML-DSA-87 over `qorechain-msg-v1|chainId|text` 🧪 S3: confirm the returned shape (`signature`, `pub_key`, encoding) |
| `qorexSignAndBroadcast(...)` / `native.signAndBroadcast(chainId, signer, msgs, fee, memo)` | hybrid tx; returns `{txHash, code, shield}` `[OBSERVED by other teams]` |
| **Never** | `useTx` from `@qorechain/react` (classical only, rejected by the chain); `window.qorex.evm` for anything PQ |

## 9. Platform services
| Service | Account | How it's set up | Free-tier limits |
|---|---|---|---|
| Neon | org `org-crimson-cloud-90064199`, project `qorescope` (`damp-bird-11185148`) | `neonctl` (done) | 0.5 GB, 190 compute-h |
| Vercel | team `abhishek-s-projects-c6c0ff0c`, project `qorescope` | `vercel` CLI (linked); root dir `apps/web` | Hobby: 100 GB-h functions, crons daily only |
| Upstash Redis | via Vercel Marketplace `upstash/upstash-kv`, name `qorescope-redis`, free | owner accepts terms once (link in CURRENT-STATE), then `vercel integration add upstash/upstash-kv --name qorescope-redis --plan free` | 500k commands/month |
| GitHub Actions | repo `Abhishek222983101/qorescope` (public) | `gh secret set` for `DATABASE_URL`, `CRON_SECRET`, `AGENT_MNEMONIC` | unlimited minutes on public repos |
| build.qorechain.io | owner's account | owner creates the project page; Build GitHub App installed on the repo | |

## 10. Credits we owe in README
QoreChain kits above, create-qorechain-dapp, workshop-4 code (receipt flow), L2BEAT / ETHBEAT (method), the Bouncer pattern (on-chain msg-v1 rebuild), Wicketgate and Vigil (related work), NiryatIQ (our UI shell), 21st.dev / Magic UI components (MIT).

## 11. Verified facts and corrections (2 Dec, P4 to P6)
- **Precompile addresses in Solidity are lowercase** (`0x…0a01`, `0x…0a02`): solc rejects the package's uppercase `A` as a bad checksum.
- **`pqcKeyStatus` returns four values**: `(bool registered, uint8 algorithmId, bytes pubkey, bool possessionProven)`. `IQORE_PQC_ABI` in `@qorechain/evm` 0.14.0 lists only three, so it is out of date. A registered account's reply is 2,752 bytes; an **unregistered** account's is **160 bytes (5 words)**, which the contract's length check must allow.
- **Precompiles have no code** (`eth_getCode` is `0x`), so a high-level Solidity call fails its code-size check. Attestations uses low-level `staticcall`. `pqcVerify` reverts with "unknown method" on a call with no selector.
- **Signed bytes**: `"qorechain-msg-v1|" + chainId + "|" + data`, raw UTF-8, ML-DSA-87 over those bytes (no hashing). Signature 4,627 bytes, public key 2,592 bytes.
- **Registration**: `signProofOfPossession` + `buildRegisterPqcKeyMsg`, **signed classically**. After it the account reads `possession_proven: true`. An older registration (the owner's wallet) can read `false` (Q-12).
- **KEM key**: `msg.pqc.registerKemKey({sender, algorithmId, publicKey})` from `@qorechain/sdk`, hybrid-signed. QoreSeal's own `buildRegisterKemKeyMessage` returns pre-encoded bytes that the SDK signer's registry does not accept ("empty address string"). Keys come from `deriveSealKeys({mnemonic})`.
- **Windows** (`openEvmWindowMsg`): up to 17,280 blocks, 1,000 txs, 16 `allowedTargets`; a scoped window refuses contract creation. `maxValue` is a cap (value plus max fee of every admitted tx), not an escrow.
- **Gas**: `Attestations.publish` with a real ML-DSA-87 verification uses about **408,000 gas**, far under the 1.75M first estimated. Deploy about 1.3M. The whole of P5 cost about 0.57 QOR.
- **Account derivation**: `deriveUnifiedAccount(mnemonic, 0)` from `@qorechain/sdk` gives the same address as `@qorechain/wallet-adapter`'s `generateQoreWallet`.
- **Tx search** (REST): `message.action='/qorechain.rdk.v1.Msg…'`, optionally `AND tx.height>=N`; events `rdk_fraud_upheld`, `rdk_withdrawal_executed`, `rdk_rollup_deposit`, `rdk_data_posted`. Messages can be wrapped in authz `MsgExec`.
- **RDK receipts read the layer's whole anchor history** (`getAnchors`); Qorescope's `rdkLatest` client answers that call with the latest anchor only, and large layers report "history too large" for older batches.
- `verifySettlementReceipt` gives a `reason` string on failure, for example "the chain's batch does not carry the receipt's state root".
