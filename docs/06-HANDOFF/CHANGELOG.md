---
doc: changelog
status: empty
last_updated: 
---

# CHANGELOG

## 2026-12-03
- New Proof page: every claim re-checked against the chain, mapped to the judging criteria, with who signed each one.
- Rollup pages show an independent re-execution of every batch we can replay, compared with the roots the chain recorded.
- Accounts with no post-quantum key yet can register one with a single QoreX transaction from the verdict form; sign-in works for them too.
- Security headers and a Content-Security-Policy on every page.
- `pnpm verify` re-checks the claims from a fresh clone, with no keys.

## 2026-12-02 (P7 to P9)
- Publish a post-quantum signed verdict from `/verify`: sign in QoreX, pay 0.25 QOR, the contract checks the signature on chain.
- New pages: Signed verdicts, Watchers, My watchlist. Star rollups after signing in with QoreX; a banner says when one changed.
- Rollup pages carry a live badge with copy-paste snippets.
- New public endpoints: verdicts, badge, MCP server (5 read-only tools), OpenAPI document, auth, watchlist.

## 2026-12-02
- Landing, method and developers pages with live data; rating engine m1; indexer every 10 minutes.
- Rollup board and rollup pages; public read API; settlement receipt verification with a tamper demo; Attestations contract deployed on testnet.
