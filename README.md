<img src="docs/assets/banner.gif" alt="Every lock gets tested eventually: archive film of a vault door" width="100%">

<p align="center">
  <a href="https://qorescope.vercel.app"><img src="https://img.shields.io/badge/live-qorescope.vercel.app-0f8a4c?style=flat-square" alt="Live app"></a>
  <a href="https://qorescope.vercel.app/proof"><img src="https://img.shields.io/badge/proof-10%2F10%20claims%20checked%20live-0f8a4c?style=flat-square" alt="Proof"></a>
  <img src="https://img.shields.io/badge/re--executed%20batches-0%20differ-0f8a4c?style=flat-square" alt="Re-execution">
  <img src="https://img.shields.io/badge/tests-300%2B%20passing-0f8a4c?style=flat-square" alt="Tests">
  <img src="https://img.shields.io/badge/WCAG%20AA-0%20serious%20issues-0f8a4c?style=flat-square" alt="Accessibility">
  <img src="https://img.shields.io/badge/track-Quantum%20Pass-1f47b8?style=flat-square" alt="Track">
  <img src="https://img.shields.io/badge/licence-MIT-595363?style=flat-square" alt="MIT">
</p>

<p align="center"><b>The independent risk monitor for QoreChain rollups.</b><br>Built for <i>Build Before Q-Day</i>, the QoreChain Developer Fest.</p>

| | |
|---|---|
| 🌐 **Live app** | https://qorescope.vercel.app |
| 🎬 **Demo video (2:46)** | https://youtu.be/-1CQ2PhdwBE |
| ✅ **Proof, checked live** | https://qorescope.vercel.app/proof |
| 📜 **Attestations contract** | `0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798` (qorechain-diana EVM) |
| 🔐 **Real QoreX verdict on chain** | [fee tx](https://dashboard.qorechain.io/explorer/tx/3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830) · [verdict tx](https://dashboard.qorechain.io/explorer/tx/0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3) |
| 🤖 **For AI agents** | [`llms.txt`](llms.txt) · [OpenAPI](https://qorescope.vercel.app/api/openapi.json) · MCP at `https://qorescope.vercel.app/api/mcp` |

## 🎬 Watch the demo (2:46)

<a href="https://youtu.be/-1CQ2PhdwBE"><img src="docs/cover.png" alt="Watch the Qorescope demo on YouTube (2:46)" width="100%"></a>

<p align="center"><a href="https://youtu.be/-1CQ2PhdwBE"><b>▶ Watch the 2:46 demo on YouTube</b></a></p>

---

## 🎯 The problem

On paper every QoreChain rollup looks the same. Same settlement, same sequencing, same data on the chain.

On chain they behave nothing alike. Some get caught posting bad batches. Some never anchor their state. Some quietly stop. Nobody tells you which is which, and Q-Day makes the question urgent: the day quantum computers break classical keys, only rollups with real post quantum settlement still hold.

## 💡 The idea

An independent rating, like L2BEAT for QoreChain, where **every number links to its source** and **nothing needs our word**. You should be able to check any claim yourself, break it, and sign your own verdict with a post quantum key.

## ✨ What Qorescope does

| | |
|---|---|
| 🌸 **Rates every rollup** | A stage, a grade and six risks for all 29 rollups, read straight from the chain. |
| 🔁 **Re-executes the batches** | Replays each rollup's posted data with the RDK's own rules and compares both roots with the chain. 0 differ. |
| 🧾 **Lets you break a receipt** | Rebuilds any settlement receipt from live chain state, checks it six ways, then fails when one digit changes. |
| ✍️ **Records signed verdicts** | You sign in QoreX with ML-DSA-87, pay a hybrid fee, and our contract checks the signature on chain with `pqcVerify`. |
| 🔔 **Keeps watching** | Star rollups, connect Telegram, and get a message when one changes stage or grade or gets caught. |
| ✅ **Proves itself** | The Proof page and `pnpm verify` recheck every claim against the chain. |

## ⚡ See it move

<table>
<tr>
<td width="50%" valign="top"><img src="docs/assets/demo-rollup.gif" alt="A rollup page: rosette, six risks, sources"><br><sub><b>1. Every colour has a reason.</b> Six risks, each with its on-chain source.</sub></td>
<td width="50%" valign="top"><img src="docs/assets/demo-replay.gif" alt="Independent re-execution: every batch matches"><br><sub><b>2. We replay every batch.</b> Our roots against the chain's roots.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/assets/demo-tamper.gif" alt="A receipt fails after one digit changes"><br><sub><b>3. Break a receipt.</b> One digit changed, five of six checks fail.</sub></td>
<td width="50%" valign="top"><img src="docs/assets/demo-verdict.gif" alt="Signing and paying for a verdict in QoreX"><br><sub><b>4. Sign it with QoreX.</b> A real wallet, a hybrid fee, checked on chain.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/assets/demo-board.gif" alt="The rollup board: filter, sort, ranked by stage"><br><sub><b>5. The board.</b> Every rollup ranked by stage, filter and sort in one click.</sub></td>
<td width="50%" valign="top"><img src="docs/assets/demo-telegram.gif" alt="Telegram alerts connected and the watchlist listed"><br><sub><b>6. Telegram alerts.</b> Connect once, get told when a rating changes.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/assets/demo-proof.gif" alt="The Proof page rechecking every claim against the chain"><br><sub><b>7. The Proof page.</b> Every claim read again from the chain as you watch.</sub></td>
<td width="50%" valign="top"><img src="docs/assets/demo-verify-cli.gif" alt="pnpm verify passing every check from a fresh clone"><br><sub><b>8. pnpm verify.</b> The same checks from a terminal, no keys needed.</sub></td>
</tr>
</table>

## 🧪 Test it yourself in five minutes (no wallet needed)

1. Open **[the board](https://qorescope.vercel.app/rollups)**. Every rollup on the chain, ranked by stage.
2. Open **[bergwacht-1](https://qorescope.vercel.app/rollups/bergwacht-1)**. Read why each risk is its colour and click any **source**.
3. Scroll to **Independent re-execution**. Every batch matches the chain.
4. Open **[a real receipt](https://qorescope.vercel.app/verify?rollup=bergwacht-1&batch=5)**. Six checks pass. Press **Change one digit** and watch five fail with the chain's own reason.
5. Open **[Proof](https://qorescope.vercel.app/proof)**. Every on-chain claim is read again from the chain while you watch.

With QoreX on the testnet you can also sign in, star rollups, connect Telegram and publish your own verdict from the verify page.

From a terminal, with no keys and no database:

```bash
git clone https://github.com/Abhishek222983101/qorescope && cd qorescope
pnpm install && pnpm verify --site https://qorescope.vercel.app
```

## 🏗️ Architecture

<img src="docs/assets/architecture.svg" alt="Animated architecture: QoreChain feeds the indexer, replay worker and receipt check; Postgres feeds the app, API, MCP and Telegram; verdicts go through the Attestations contract and pqcVerify" width="100%">

<details><summary>Text version (for screen readers and agents)</summary>

```mermaid
flowchart LR
  C[(QoreChain testnet<br/>REST and EVM)] -->|every 10 min| I[Indexer<br/>GitHub Actions]
  I --> D[(Postgres)]
  D --> R[Rating engine m1]
  R --> W[Web app, API, MCP, badge, feed]
  C -->|live| V[Receipt check<br/>RDK, six checks]
  V --> W
  C -->|posted data| P[Replay worker<br/>RDK qledger rules]
  P --> D
  D --> T[Telegram alerts]
  W -->|verdict| A{{Attestations contract<br/>pqcKeyStatus + pqcVerify}}
  A --> C
```

</details>

## 🔐 How a verdict reaches the chain

<img src="docs/assets/verdict-flow.svg" alt="Animated verdict flow: prepare, sign in QoreX, pay 0.25 QOR, pqcVerify, on chain" width="100%">

<details><summary>Step by step (sequence diagram)</summary>

```mermaid
sequenceDiagram
  participant U as You in QoreX
  participant Q as Qorescope
  participant X as QoreChain
  participant K as Attestations contract
  U->>Q: Prepare a verdict for a batch
  Q->>X: Re-check the receipt and your key
  Q-->>U: The exact text to sign
  U->>Q: ML-DSA-87 signature (QoreX)
  Q->>X: Verify it against your registered key
  U->>X: Pay 0.25 QOR in a hybrid transaction
  Q->>X: Check the payment, then relay
  X->>K: publish(verdict, signature)
  K->>X: pqcKeyStatus and pqcVerify
  K-->>Q: Recorded, or refused with a reason
```

</details>

## 🧾 Proof

| What | Evidence |
|---|---|
| A real QoreX hybrid transaction, both signatures verified by the chain | [E-21](https://dashboard.qorechain.io/explorer/tx/9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B) |
| A verdict signed and paid in a real QoreX wallet, verified by `pqcVerify` | [E-27 fee](https://dashboard.qorechain.io/explorer/tx/3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830) · [E-28 verdict](https://dashboard.qorechain.io/explorer/tx/0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3) |
| The contract calls both post quantum precompiles | [deploy tx](https://dashboard.qorechain.io/explorer/tx/0xfaf139236e65c7c2ecf9c719760282afaabfd8e154cabe922f6d72ddadf676c1), 27 Foundry tests |
| Tampered signatures, replays and wrong keys are refused | [E-12](https://dashboard.qorechain.io/explorer/tx/0x363beed7740ffec14141b8a5bcaf5ead2ccdd4020f087266b7640c8d03e11c82) |
| The publisher key has proof of possession; its encryption key is registered | E-07, E-08 |
| Every claim, rechecked live | [/proof](https://qorescope.vercel.app/proof) · [docs/PROOF.md](docs/PROOF.md) |

## 🧰 QoreChain tech used

| Kit or feature | Where |
|---|---|
| RDK (receipts, re-execution) | `packages/core/src/chain/receipts.ts`, `apps/worker/src/replay.ts` |
| QoreSign (message signing, verification against the chain) | `apps/web/src/lib/verdicts.ts`, `auth-verify.ts` |
| QoreChain SDK and EVM (hybrid signing, EVM windows) | `apps/web/src/lib/relayer.ts`, `scripts/` |
| qorechain-pqc and QoreSeal (keys, encryption key registry) | `scripts/register-publisher.mjs`, `scripts/register-kem.mjs` |
| QoreX (connect, sign, hybrid transactions, sign in) | `apps/web/src/lib/qorex.ts` |
| PQC precompiles `0x…0a01` and `0x…0a02` | `contracts/src/Attestations.sol` |

## 🆚 How it compares

| | Qorescope | Qorva | Vigil Watchtower | Wicketgate | SDIQT |
|---|---|---|---|---|---|
| Rates every rollup with sourced reasons | ✅ 29 | board of 21 | audit of others | board | not stated |
| Re-executes batches | ✅ | ✅ | ✅ | ✅ | ✅ STARK |
| Break a receipt in one click | ✅ | not stated | not stated | not stated | not stated |
| User verdicts signed with ML-DSA-87, checked by `pqcVerify` | ✅ | not stated | not stated | watcher attestations | not stated |
| Telegram alerts, API, MCP, badge, feed | ✅ | partly | not stated | not stated | not stated |
| Independent (runs no rollup of its own) | ✅ | no | no | no | no |

From each team's public project page on 3 December 2026.

## 🤖 For AI agents

Read [`llms.txt`](llms.txt) first. In short: Qorescope rates all QoreChain rollups from chain data, replays their batches, verifies settlement receipts live, and records ML-DSA-87 signed verdicts through a contract that calls `pqcVerify`. Every claim is machine checkable through `pnpm verify`, `/api/openapi.json`, and the MCP server at `/api/mcp` (tools: `list_rollups`, `get_rollup_risk`, `verify_receipt`, `latest_incidents`, `list_verdicts`).

## 🛠️ Run it locally

```bash
pnpm install
cp .env.example .env            # names only; fill your own values
pnpm db:migrate && pnpm index   # fill the database from the chain
pnpm dev                        # http://localhost:3000
pnpm test                       # core, db, web, worker, contracts
```

## 📚 Documents

[Proof](docs/PROOF.md) · [Limits](docs/LIMITS.md) · [Threat model](docs/THREAT_MODEL.md) · [AI usage](AI_USAGE.md) · [Security](SECURITY.md) · [Rating method](docs/03-SYSTEM/METHOD.md) · [Architecture](docs/03-SYSTEM/SYSTEM-ARCHITECTURE.md) · [Decisions](docs/04-DELIVERY/DECISIONS.md)

## 🙏 Credits

QoreChain kits and docs, the workshop receipt flow, L2BEAT (now ETHBEAT) whose stage definitions our stages adapt (not endorsed by them), Wicketgate, Vigil and Qorva as related work, shadcn/ui and Magic UI (MIT), Next.js, Drizzle, Neon, Upstash, viem, cosmjs, Playwright, Foundry, Remotion.

MIT licensed. Testnet only. A heuristic, not an audit. Limits are listed in [docs/LIMITS.md](docs/LIMITS.md).
