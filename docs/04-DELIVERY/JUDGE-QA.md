# JUDGE-QA (prepared answers; also used for the README FAQ and video)

| Question | Answer |
|---|---|
| Is this an audit? | No. It is a published heuristic (method m1) over chain data, and every input links to its source. LIMITS.md lists what it cannot see. |
| How do I know the numbers are real? | Each value has an evidence label and a source link. `pnpm verify` re-checks the claims against chain state without keys. |
| What is post-quantum about it? | Rollup settlements are anchored with ML-DSA-87 (Dilithium-5) signatures, and we re-verify those receipts from chain. Verdicts are ML-DSA-87 signed and checked on chain by `pqcVerify` against the signer's registered key with proof of possession. The user's action is a hybrid transaction. |
| Why so many frauds? | Many testnet frauds are deliberate drills. We show them as incidents and as proof that independent watchers work. |
| Couldn't the server lie? | Receipts and signatures are verified against chain state, not our database. The method is public and recomputable. Verdicts live in a contract we don't control the checks of. |
| Why does the user pay 0.25 QOR? | It funds the relayer's gas (one `pqcVerify` costs about 0.22 QOR) and stops spam. It is also the required hybrid-signed transaction, bound to the verdict by its memo. |
| What did you reuse? | QoreChain kits and create-qorechain-dapp (credited); our own NiryatIQ UI shell; 21st.dev / Magic UI components (MIT); the L2BEAT method (credited). No other team's code. |
| How is it different from the explorer, Wicketgate or Vigil? | The explorer has no rollup view. Wicketgate re-executes six rollups for its own exit market. Vigil audits rollups. None publishes ratings, a verify-any-receipt tool or signed verdicts. |
