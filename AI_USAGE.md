# AI usage

Qorescope was built with an AI coding assistant (Claude Code, using Anthropic's Claude Sonnet and Opus models) working under the direction of the human builder, Abhishek (GitHub: Abhishek222983101). This page says what each did and how the output was checked.

## What the human decided and did
- Chose the track (Quantum Pass), the idea (an independent risk monitor for rollups), the scope, the cut lines and the quality bar, and approved each phase before it was built.
- Wrote the project page, the licence choice and the submission details.
- Owned every action that needs a key: funded accounts, signed in with the QoreX extension, sent the QoreX transactions, and approved or refused every wallet prompt. The assistant never held or saw the owner's keys or seed phrase; the publisher key lives only in a protected file and a Vercel sensitive variable.
- Set the rule that nothing is claimed unless it is real, and that test runs must not spend credits or send messages.

## What the assistant did
- Researched the chain's documentation and public endpoints, and the other fest projects' public pages.
- Wrote the code (indexer, rating engine, web app, API, MCP server, Solidity contract, tests), the documents in `docs/`, and the scripts.
- Ran the commands, tests and deployments, and reported failures as found.

## How outputs were checked (not taken on trust)
- **Chain facts were read, not assumed.** Precompile ABIs, signed-byte layout, signature sizes and gas were measured against the live testnet; where the published package was out of date (the `pqcKeyStatus` ABI) the difference is recorded in `docs/03-SYSTEM/INTEGRATIONS.md` §11.
- **Tests with real data.** 96 web tests, 160 core tests, 12 database tests against the live database, 27 contract tests (a Solidity-versus-TypeScript parity test uses shared vectors), and 40 browser tests that also run daily against the deployed site.
- **The contract verified a real post-quantum signature on chain**, and tampered variants were refused (E-12).
- **Failures found by checking are recorded**, not hidden: a production-only crash (D-26), a silent data-truncation bug in the indexer (D-27), a contract length bug, a rate-limit that would have signed users out, an indexer loop that died on cancellation (D-33), and a sign-in check that rejected new wallets. Each has a test.
- **Honest labels.** Evidence says who signed it: the real QoreX extension, our test stand-in wallet with real keys, or our service (`/proof`, `docs/evidence/INDEX.md`). `docs/LIMITS.md` lists what we do not do.
- **Independent verification anyone can run:** `pnpm verify` re-reads the chain claims, re-verifies receipts and reproduces the verdict text vectors from a fresh clone with no keys.

## What AI-generated content appears in the product
None is shown to users as written by a person. The rating text is produced by fixed rules (`packages/core/src/method`), not by a language model at runtime. No LLM is called by the app.

## Libraries
Open-source libraries are credited in `README.md`.
