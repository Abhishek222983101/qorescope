---
doc: threat-model
status: filled
last_updated: 2026-12-02
---

# THREAT-MODEL (source for the repo-root `THREAT_MODEL.md`, written in P11)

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
| T-04 | Cross-chain replay (mainnet ↔ testnet) | `qorechain-diana` is in the signed prefix and hard-coded in the contract | forge test with another chain id fails | |
| T-05 | Classical-only (Q-Day) forgery of a user action | verdicts need ML-DSA-87 (no ECDSA path); the fee tx is hybrid via QoreX; sign-in is checked against the on-chain ML-DSA key | the contract has no ECDSA branch | the EVM relayer tx itself is classical, but it only carries a PQ-signed payload, so forging it gains nothing |
| T-06 | Relayer drained by spam | the fee tx (0.25 QOR) is required and single-use; daily cap of 40; balance floor; rate limits per address and IP | API tests: reused fee → 409; cap → 503 `relay-paused` | an attacker who pays fees just pays us |
| T-07 | Publisher key leak | the key exists only in Vercel sensitive env + local 0600 file; `server-only` import; CI bundle grep; testnet only with low balance | CI step | Vercel account compromise |
| T-08 | A malicious operator games the grade (for example by posting no-op batches to look live) | liveness is one petal of six; anchored share + receipt validity + independent challengers can't be faked cheaply; incidents are permanent | fixtures | gaming liveness is possible, so documented in LIMITS |
| T-09 | Sybil "independent" challengers (an operator challenging itself from a 2nd account) | labelled "independent" means ≠ creator and ≠ any submitter; we show addresses and links, not trust | | can't be fully solved on chain; documented |
| T-10 | Stale data presented as current | "as of" stamp + health banner at > 30 min | `/api/health` test | |
| T-11 | Server lies in ratings | method public + `pnpm verify` recomputes sample ratings from chain + rating inputs stored with hashes | verify script | users must trust the code they run |
| T-12 | Chain REST DoS through us | pages read Neon only; live routes rate-limited; CDN cache | load: 1,000 board requests → 0 REST calls | |
| T-13 | Session theft / CSRF on watchlist | HttpOnly + Secure + SameSite=Lax cookie; state-changing routes need a JSON content type and same origin (Origin header check) | api test | |
| T-14 | XSS through rollup ids, memos or labels from chain | React escaping; never use `dangerouslySetInnerHTML`; ids validated by regex; CSP | lint rule | |
| T-15 | Sign-in replay | single-use nonce, 10 min expiry, domain + chain id checked | api test | |
| T-16 | Sealed report readable by us | sealing happens in the browser with the operator's on-chain KEM key; we store ciphertext only | unit: open fails without the secret key | metadata (who reported which rollup) is visible |
| T-17 | Mis-attributing a watcher to a team | labels only from public sources with a link; otherwise the address only | | |

## Q-Day walk-through
On Q-Day, an attacker can derive secp256k1 private keys from public keys.
- **They cannot publish a verdict as you:** the contract requires your ML-DSA-87 signature, checked against your on-chain registered key.
- **They cannot fake a settlement receipt:** anchors are ML-DSA-87 signed by the layer creator, and the RDK re-checks the signature from chain.
- **They can forge the relayer's classical EVM transaction**, but that transaction only carries an already-PQ-signed verdict. A forged relayer tx can only re-submit valid verdicts (idempotent by id) or waste gas.
- **The publisher's Cosmos-side actions are hybrid**, so they need ML-DSA too.

## Out of scope
- Bugs in QoreChain or the RDK.
- Physical or social attacks.
- Mainnet funds (none used).
