# Limits

What Qorescope does not do, does only partly, or cannot know. Listed so nobody has to find them by accident.

## What the ratings are
- A **heuristic from published rules** (method m1), not an audit and not investment advice. Anyone can recompute a rating from the method and the chain data.
- Stages adapt L2BEAT's (now ETHBEAT's) published definitions. They are not endorsed by that team and are not their ratings.
- **Testnet only.** Drills, faucet money and rollups built for the fest do not behave like mainnet.
- **Anchored share is measured over the newest 50 batches**, not the whole history.
- We **cannot see** off-chain operator promises, multisigs or upgrade keys. The chain has no rollup-upgrade mechanism we can read `[ASSUMED]`.
- "Independent watcher" means an account other than the batch's submitter. One operator could challenge itself from a second account; the chain cannot tell, so we show addresses and links rather than claiming trust.
- Gaming liveness (posting no-op batches) is possible. Liveness is one of six petals, and the other five cannot be faked as cheaply.

## What we do not verify
- **Re-execution is partial.** We verify settlement receipts and anchors against live chain state (the six RDK checks) for every rollup, and we **independently re-execute batches** (replay the posted data from an empty ledger with the RDK's qledger-v1 rules and compare the roots) for rollups of up to 100 batches whose data the chain still holds. We do **not** replay: rollups over 100 batches (for example `sealed-scouts-1`, `setoff-1`, `wicketgate-pay`, `lazarus-1`), rollups whose early data the chain has pruned (it keeps posted data about ten days and a replay must start at the first batch), and non-qledger rollups (the `cloister` family). Those show "can't replay" with the reason, never a guess. Projects such as Qorva, Vigil, Wicketgate and SDIQT replay more than we do.
- The chain removes a batch when fraud is upheld, so a batch that was proven wrong is no longer in the batch list and cannot be shown as "differs"; the fraud record shows it instead.
- **Older batches of very large layers cannot be verified live.** The RDK reads a layer's whole anchor history, which is tens of megabytes for layers like `sealed-scouts-1` (3,900+ batches). For layers over 400 batches only the newest anchored batches are checked live, and the page says so.
- A **verdict proves who signed a claim**, not that the claim is true. The contract checks the signature and key; the receipt hash lets anyone re-verify the claim themselves.

## Data
- Data, and therefore alerts, are at most about **10 minutes old**. The indexer re-queues itself from GitHub Actions; GitHub's own cron did not start reliably, so a stalled loop is possible. `/api/health` and the header say how old the data is, and turn amber after 30 minutes.
- The only source is the chain's public REST (`api-testnet.qore.host`), which is rate-limited and has no CORS. The browser reads it directly in exactly one place (checking a key status before a verdict).
- Transaction searches are paged; a cut-off search throws instead of silently truncating (we found and fixed such a bug).
- Unknown rollup ids show a "not found" page with HTTP 200 in the UI; the API returns a real 404.

## Verdicts and wallets
- Two of the three **published verdicts** (bront-1 batches 65 and 69) were sent by our **test stand-in wallet** using real keys, not the QoreX extension. The third (batch 66, E-27 and E-28) was signed and paid with the **real QoreX extension**, as were the hybrid transfer in E-21 and sign-in.
- A QoreX account must have a **post-quantum key registered with proof of possession**. A brand-new account gets one with its first transaction. The owner's original wallet was registered before proof of possession existed (Q-12), so the strict contract refuses it; the app says so before charging anything.
- Publishing costs **0.25 QOR**. Publishing pauses (and says so before you pay) when the publisher's balance is low or the daily cap of 40 is reached.
- The relayer's EVM window allows 100 transactions per window and is renewed automatically; the relayer's own EVM transaction is classical, but it only carries an ML-DSA-signed payload.
- Sign-in proves control of an address with the classical signature when the account has no post-quantum key yet. If the account has one, both halves are checked.

## Not built
- **Alerts are Telegram only** (and an Atom feed): no email and no webhooks. They cover rating changes (stage or grade) and upheld fraud challenges on rollups you watch, they are sent after each indexer run (about every 10 minutes, not instantly), and only for events after you connected (no backlog). A person who blocks the bot is unlinked automatically.
- **No private report to an operator** (QoreSeal sealing is designed, not built).
- No fork/what-if and no CI action. Replay runs on a schedule, not on demand in the browser.
- No mainnet. No mobile app. Tested on current Chromium at 1280 px and 390 px.

## If something here looks wrong
Open an issue. Everything above is also reflected in `docs/04-DELIVERY/CURRENT-STATE.md`.
