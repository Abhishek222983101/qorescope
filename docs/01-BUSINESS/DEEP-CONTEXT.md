---
doc: deep-context
status: filled
last_updated: 2026-12-02
---

# DEEP-CONTEXT (not needed for coding)

## The fest
Build Before Q-Day: The QoreChain Developer Fest (build.qorechain.io).
- **Track:** Quantum Pass ("small" projects).
- **Prizes:** 10 × $150 jury top 10; Top-Quality $250; Quantum Campus $500 (student); AI-Native $500.
- **Jury rubric:** Works 25 · QoreChain tech (verified in repo and on chain) 25 · PQ correctness 20 · Originality 15 · UX and docs 15.

**Track requirements:** use create-qorechain-dapp; connect QoreX; deploy on testnet; one hybrid-signed transaction (traceability in SYSTEM-ARCHITECTURE §2).

**Verified rules:**
- A kit turns Verified when its package name appears in a dependency file.
- A feature turns Verified when transactions from the qor1 addresses on the project page prove it.
- create-qorechain-dapp and the Solidity PQC checks are judged by hand.

## The field (2 Dec)
- 106 Quantum Pass entries: wallets, passes, account checkers, revokers, stamps, games, sealed messages. About two thirds are "check MY account" or "sign MY thing".
- Nobody lists, rates or verifies rollups. Related work in Protocol Builders: Wicketgate (re-executes 6 rollups for its exit market), Vigil Watchtower (audits rollups).
- The bar to clear among the top entries:
  - 200+ commits, about 60 tests, a keyless re-check script;
  - CI with a daily live check, a video, a threat model;
  - 15+ Verified.

## Why judges will care
- **Evidence over pitch:** every number links to its source, and one command re-checks everything.
- **Judges can use it on the Protocol Builders rollups.**
- **It brings traction to the RDK:** a reason for rollup teams to anchor, bond and pay withdrawals properly, plus a badge for their README.
