# Project page answers (copy field by field)

## Name
Qorescope

## Tagline
The independent risk monitor for QoreChain rollups

## Category
Quantum Pass

## Description
On paper every QoreChain rollup looks the same. Same settlement, same sequencing, same data on the chain. On chain they behave nothing alike. Some get caught posting bad batches. Some never anchor their state. Some quietly stop.

Qorescope reads all of it straight from the chain. It gives every rollup a stage, a grade and six separate risks, and every number links back to the record it came from. We also replay each rollup's batches ourselves and compare the roots with what the chain recorded. So far not one has differed.

Pick any batch and Qorescope rebuilds its settlement receipt from live chain state and checks it six ways. Change a single digit and you watch it fail.

Then you can sign a verdict about that batch in QoreX with your ML-DSA-87 key. You pay a small fee in a hybrid transaction, and our contract checks your signature on chain with pqcVerify before it records anything.

Watch the rollups you care about and get a Telegram message when one of them changes. Every claim we make is on our Proof page, checked against the chain the moment you open it.

## How it's made
Architecture. A Next.js app on Vercel with Neon Postgres and Upstash Redis. An indexer runs on GitHub Actions every ten minutes. It reads batches, ML-DSA-87 anchors, fraud challenges, withdrawals and deposits from the QoreChain REST API and stores them in our database. Pages read only from that database, so a busy day never hits the chain's rate limits.

Ratings. A rating engine adapts L2BEAT's stages and risk rosette to QoreChain. It scores six risks: state validation, data availability, exit window, sequencer failure, proposer failure and post quantum settlement. Every input carries its source.

Receipts and replay. The RDK rebuilds each settlement receipt and verifies it against live chain state. A separate worker replays every batch it can from an empty ledger with the RDK's own rules and compares both roots with the chain.

Verdicts. QoreX signs the verdict text with ML-DSA-87. Our server checks that signature against the key registered on chain before anyone pays. The fee is a hybrid transaction. A relayer then calls our Attestations contract. It rebuilds the signed bytes itself, reads the key through the pqcKeyStatus precompile, requires proof of possession and checks the signature with pqcVerify. Wrong keys, replays and changed bytes are all refused, and every refusal has a Foundry test.

Kits. QoreChain SDK and EVM, RDK, QoreSign, qorechain pqc, QoreSeal and the QoreX types.

What was hard. The precompiles have no code at their address, so Solidity has to call them with a low level staticcall. The published key status ABI was missing a field, so we measured the real reply on chain. RDK receipts read a layer's whole anchor history, which is tens of megabytes for the biggest rollups, so we built a client that reads only the latest anchor. The chain also prunes posted data after about ten days, which limits how far back a replay can go. We say so on every page where it matters.

Proof. Run pnpm verify on a fresh clone with no keys and it rechecks every claim. More than three hundred unit, contract and browser tests run in CI, and the browser suite also runs against the live site every day.

## Cover image
~/qorescope/docs/cover.png

## Public GitHub repository
https://github.com/Abhishek222983101/qorescope

## Video
(the YouTube link, after the render)

## Demo
https://qorescope.vercel.app

## Testnet addresses (one per line)
qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh
qor1xyrrcmv5x5da80jc6nwgfax9e4d8tl4j2zehk7
qor12wdah9zyzl96u4fy6zz44zpnatsangmktst9j7
qor1k04rkqktkxfsw6q9k7a9jr42xth873ucy078ld

## Kits and SDKs used (tick only these)
- QoreChain SDK: TypeScript (the first one)
- qorechain-pqc: TypeScript
- QoreSign: TypeScript
- QoreSeal: TypeScript
- QoreX integrations: TypeScript (the first one)
- RDK: TypeScript (the first one, not the CLI)

## Network features used (tick only these)
- Hybrid ML-DSA-87 transactions
- PQC key registration with proof of possession
- EVM window (incl. scoped)
- Solidity PQC signature check
- Solidity PQC key status
- QoreSeal and the encryption key registry
- Sign In With QoreChain
- MCP server or qore CLI

## Special awards
- Quantum Campus: tick (you are a student)
- AI-Native: tick (AI_USAGE.md is in the repo)
- Regional: India
