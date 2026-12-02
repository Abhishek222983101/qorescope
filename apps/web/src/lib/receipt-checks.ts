/** The six checks of an RDK settlement receipt, in the verifier's order, with a one-line plain meaning each. */
export const CHECKS: { key: string; name: string; means: string }[] = [
  { key: "rollupLayerBinding", name: "Rollup belongs to its layer", means: "The chain says this rollup is bound to the layer named in the receipt." },
  { key: "batchStateRoot", name: "Batch state root matches", means: "The batch on chain carries the same state root as the receipt." },
  { key: "anchorOnChain", name: "Anchor exists on chain", means: "An anchor on chain matches the receipt's root, height, time and signature." },
  { key: "creatorAuthority", name: "Signing key read from chain", means: "The key is the creator's registered ML-DSA-87 key, read from chain, not taken from the receipt." },
  { key: "pqcSignature", name: "ML-DSA-87 signature valid", means: "The post-quantum (Dilithium-5) signature over the anchor verifies against that key." },
  { key: "chainBinding", name: "Chain binding holds", means: "The receipt names the chain that was queried, so a mainnet receipt cannot pass as a testnet one." },
];
