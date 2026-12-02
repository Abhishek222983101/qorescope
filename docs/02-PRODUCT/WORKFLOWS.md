---
doc: workflows
status: filled
last_updated: 2026-12-02
---

# WORKFLOWS (app flow): every journey, with loading, empty and error states

## W-1 Judge path (no wallet, about 60 s)
1. `/` → hero → "Open the board".
2. `/rollups` → sorted by stage then score → click a Stage 1 rollup.
3. `/rollups/[id]` → read "Funds can be lost if…" → Batches table → "Verify" on the newest anchored batch.
4. `/verify?rollup=…&batch=…` → 6 checks tick → VALID stamp → "Change one digit" → NOT VALID.
5. `/verdicts` → open a verdict's EVM tx and fee tx on the explorer.

## W-2 Publish a verdict (wallet)
1. On `/verify` after a check → "Publish a signed verdict" → the stepper starts.
2. **Connect:**
   - QoreX missing → a card with install links;
   - wrong network → steps to switch to testnet;
   - connected → short address shown.
3. **Sign:** the draft text is shown in full (Plex Mono) → "Sign in QoreX" → popup → the server verifies against the on-chain key.
   - Error "key not registered" → link to the dashboard to register.
4. **Pay 0.25 QOR:**
   - "Approve in QoreX" → hybrid tx → the server confirms the fee and relays.
   - The spinner says "Checking the fee on chain…", then "Publishing on chain…".
5. **Published:** stamp + EVM tx link + fee tx link + "View in feed".
   - Errors keep the draft: `refused:<Code>` with a plain sentence; `relay-paused` → "Publishing is paused for today; your signed draft is saved for 10 minutes."
   - Expired → "Start again" (one click; keeps the selection).

## W-3 Sign in + watchlist (could)
1. "Sign in" in the top bar → QoreX signs the SIWQ-format message → the session is set.
2. Star a rollup on the board → it appears in `/watchlist`.
3. On a later visit, a banner lists rollups whose stage or grade changed since then.

## W-4 Rollup team badge
1. Rollup page → "Badge" → copy the Markdown `[![Qorescope](https://qorescope.vercel.app/api/badge/<id>)](https://qorescope.vercel.app/rollups/<id>)` → a toast confirms the copy.

## W-5 AI agent (MCP)
1. `/developers` → copy the MCP config `{ "mcpServers": { "qorescope": { "url": "https://qorescope.vercel.app/api/mcp" } } }`.
2. Ask "Which QoreChain rollups are Stage 1?" → `list_rollups {stage:"1"}`.

## W-6 Skeptic
1. `git clone` → `pnpm i` → `pnpm verify` → the table prints `N/N passed`, with each check's source.

## States, every screen
| State | Rule |
|---|---|
| Loading | skeleton rows with the final layout's shape; never a full-page spinner; verify shows per-check progress |
| Empty | one sentence + one action (for example "No incidents on this rollup. That's good." / "No verdicts yet. Publish the first one.") |
| Stale data | banner "Data is N minutes old; the indexer is catching up." when health age > 30 min |
| Upstream 429 | "The chain is busy. Showing the last checked result from HH:MM." (cached) |
| Not found | rollup id unknown → 404 page with a search box |
| Error | plain message + retry; inputs kept; never a stack trace |
