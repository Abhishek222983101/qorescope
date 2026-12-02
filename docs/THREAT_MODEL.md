
# Threat model

How Qorescope can be attacked, what stops it, what proves that, and what remains. Each row says whether the mitigation is built and tested. Rows are honest about gaps.

## Actors and assets
- **Actors:**
  - a visitor (anonymous);
  - a signed-in user (QoreX);
  - a malicious user;
  - a malicious rollup operator who wants a good grade;
  - a compromised or cheating Qorescope server (the relayer and DB);
  - the chain REST (trusted for state, but can be stale or rate-limited);
  - a quantum attacker (Q-Day: can forge secp256k1/ECDSA but not ML-DSA-87).
- **Assets:**
  - the integrity of the ratings;
  - the integrity of the published verdicts;
  - the publisher's funds (about 100 QOR);
  - user sessions;
  - service availability.

## Trust assumptions
1. QoreChain consensus and the precompiles are correct.
2. ML-DSA-87 is secure.
3. RDK `verifySettlementReceipt` with a chain client re-reads every field from chain.
4. Ratings are a **heuristic computed by us**; anyone can recompute them from the public method and chain data (`pnpm verify` checks samples).

## Threats
| T | Threat | Mitigation | Test / evidence | Residual |
|---|---|---|---|---|
| T-01 | A forged receipt is shown as VALID | the server always calls `verifySettlementReceipt(r, {client})` (mode `chain`); a client-supplied receipt is never trusted; the UI shows the `mode` | tamper test: 1 nibble → NOT VALID (unit + e2e + `pnpm verify`) | depends on RDK correctness |
| T-02 | Verdict forged in someone's name | the contract checks `pqcKeyStatus(signer)`: registered + `possessionProven` + ML-DSA-87, then `pqcVerify` over text **rebuilt on chain** | forge: wrong key, unproven key, 1-byte message change all refuse | none known |
| T-03 | Verdict replay or re-use across rollups/batches | text binds rollup, batch, receipt hash, signer, nonce, expiry and chain id; nonce per signer; id unique per (rollup, batch, signer) | forge replay/expiry tests | |
| T-04 | Cross-chain replay (mainnet ↔ testnet) | `qorechain-diana` is part of the signed prefix and hard-coded in the contract | `test_textAndSignedBytesMatchEveryTypeScriptVector` (the signed bytes include the chain id) and `test_refuses_whenOneSignedByteDiffers…`; a dedicated wrong-chain-id test is **not** written | |
| T-05 | Classical-only (Q-Day) forgery of a user action | verdicts need ML-DSA-87 (no ECDSA path); the fee tx is hybrid via QoreX. **Sign-in** is classical-only for an account with no post-quantum key yet, so a Q-Day attacker could sign in as such an account and read or edit its watchlist (no funds, no verdicts) | the contract has no ECDSA branch | the EVM relayer tx itself is classical, but it only carries a PQ-signed payload, so forging it gains nothing |
| T-06 | Relayer drained by spam | the fee (0.25 QOR) is required and checked on chain (sender, recipient, amount, memo, success, age); one payment is bound to one draft by its memo and a unique index; a daily cap of 40; a balance floor; per-IP and per-address rate limits; the signature is checked against the chain **before** anyone pays | `checkFeeTx` unit tests (every wrong payment refused); reuse is blocked by the database unique index. The cap and floor are implemented but **not** covered by an automated test | an attacker who pays the fees just pays us |
| T-07 | Publisher key leak | the key exists only in a Vercel sensitive env var and a local 0600 file; `server-only` import; CI scans the client bundle for secret names; testnet only, low balance | CI step "No secrets in the client bundle" | Vercel account compromise |
| T-08 | A malicious operator games the grade (for example by posting no-op batches to look live) | liveness is one petal of six; anchored share + receipt validity + independent challengers can't be faked cheaply; incidents are permanent | fixtures | gaming liveness is possible, so documented in LIMITS |
| T-09 | Sybil "independent" challengers (an operator challenging itself from a 2nd account) | labelled "independent" means ≠ creator and ≠ any submitter; we show addresses and links, not trust | | can't be fully solved on chain; documented |
| T-10 | Stale data presented as current | "as of" stamp + health banner at > 30 min | `/api/health` test | |
| T-11 | Server lies in ratings | the method is public and every input is shown with its on-chain source; ratings are recomputable from chain data. `pnpm verify` re-checks the chain claims, receipts and verdict text, **not** a full rating recomputation (not built) | `pnpm verify`; unit tests on fixtures | users must trust the code they run |
| T-12 | Chain REST DoS through us | pages read the database only; live routes (receipts, verdict draft) are rate-limited per IP and address; CDN cache | rate-limit tests; a load test was **not** run | a determined attacker with many IPs |
| T-13 | Session theft / CSRF on watchlist | HttpOnly + Secure + SameSite=Lax cookie; state-changing routes check the Origin header against the host | `e2e/watchlist.spec.ts`: cross-site writes get 403, forged cookie gets 401 | an XSS would defeat it, see T-14 |
| T-14 | XSS through rollup ids, memos or labels from chain | React escaping; no `dangerouslySetInnerHTML` anywhere; ids validated by regex before any query; a Content-Security-Policy that blocks framing, plugins, foreign connections and foreign images (`script-src` keeps `unsafe-inline` for Next's bootstrap) | `e2e/security.spec.ts`: headers present, no page breaks under the policy | `unsafe-inline` scripts weaken the CSP |
| T-15 | Sign-in replay | single-use nonce (atomic database update), 10 minute expiry, domain and chain id checked, address bound to the nonce | `e2e/watchlist.spec.ts`: replay and cross-address signatures refused | |
| T-16 | Sealed report readable by us | **not built** (private reports are not part of this release) | none | n/a |
| T-17 | Mis-attributing a watcher to a team | labels only from public sources with a link; otherwise the address only | | |
| T-18 | Telegram bot abuse: forged webhook calls, link-code theft or reuse, alert spam, token leak | the webhook accepts only requests carrying the secret token Telegram echoes (constant-time compare, 401 otherwise); link codes are 144-bit, single use, expire in 10 minutes and are bound to the signed-in address; only private chats are handled; each event is sent at most once per chat (`alert_log`, claimed before sending); a blocking chat is unlinked; the bot token is a Vercel sensitive variable and a CI secret, never logged or returned (`sendMessage` strips it from errors) | `e2e/telegram.spec.ts` (wrong secrets 401, malformed and replayed codes link nothing), `telegram-bot.test.ts`, `alerts.test.ts` | someone who sees a code in the 10-minute window can link their own chat to that address and receive its alerts (alerts only; no funds, no actions) |

## Q-Day walk-through
On Q-Day, an attacker can derive secp256k1 private keys from public keys.
- **They cannot publish a verdict as you:** the contract requires your ML-DSA-87 signature, checked against your on-chain registered key.
- **They cannot fake a settlement receipt:** anchors are ML-DSA-87 signed by the layer creator, and the RDK re-checks the signature from chain.
- **They can forge the relayer's classical EVM transaction**, but that transaction only carries an already-PQ-signed verdict. A forged relayer tx can only re-submit valid verdicts (idempotent by id) or waste gas.
- **The publisher's Cosmos-side actions are hybrid**, so they need ML-DSA too.
- **Watchlist sessions:** sign-in for an account with no registered post-quantum key is checked classically (see T-05). An account that has registered a key is checked with both halves.

## Out of scope
- Bugs in QoreChain or the RDK.
- Physical or social attacks.
- Mainnet funds (none used).
