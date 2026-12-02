---
doc: domain-checklist
status: filled
last_updated: 2026-12-02
---

# DOMAIN-CHECKLIST (rollup safety terms used in the UI)

| Term | Meaning |
|---|---|
| Rollup | a chain whose batches settle on QoreChain (RDK) |
| Batch | a posted state update with a state root |
| Anchor | an ML-DSA-87 signed commitment of a layer's state, on QoreChain |
| Settlement receipt | a JSON proof that a batch's state root is anchored and signed by the layer creator (6 checks) |
| Challenge | a fraud proof against a batch; if upheld, the batch is rejected and the bond slashed |
| Challenge window | the time a batch can be challenged (3,600 s default) |
| Based sequencing | ordering comes from the QoreChain inbox, not an operator |
| DA | where batch data lives (native = on QoreChain) |
| TVS | total value secured, here the rollup's deposit pool |
| Stage 0/1/2 | L2BEAT-style maturity levels (METHOD §3) |
| Watcher | an account that challenges bad batches |
