/**
 * The evidence a judge can follow end to end. Every entry has a plain claim, how it is checked, and links. Entries with a
 * `check` are re-verified against the chain each time the /proof page is built (cached for a few minutes), so a green mark
 * means "the chain says so now", not "we said so once". Mirrors docs/evidence/INDEX.md (E-xx).
 */
export type CheckSpec =
  | { kind: "cosmosTx"; hash: string; hybrid?: boolean }
  | { kind: "evmTx"; hash: string }
  | { kind: "contract"; address: string }
  | { kind: "pqcAccount"; address: string; proven?: boolean };

export type Group = "track" | "chain" | "product" | "quality";
/** Who produced it: the real QoreX extension, our test stand-in using real keys, or no wallet involved. */
export type Actor = "qorex" | "test-wallet" | "service" | "none";

export interface Evidence {
  id: string;
  group: Group;
  title: string;
  detail: string;
  actor: Actor;
  check?: CheckSpec;
  links: { label: string; href: string }[];
}

const EXPLORER = "https://dashboard.qorechain.io/explorer/tx/";
export const CONTRACT = "0xb3ea3b02cbb193076805b7ba590eaa32ee7f4798";
export const REPO = "https://github.com/Abhishek222983101/qorescope";
const gh = (p: string) => `${REPO}/blob/main/${p}`;
const tx = (label: string, h: string) => ({ label, href: EXPLORER + h });

export const GROUPS: Record<Group, { title: string; blurb: string }> = {
  track: { title: "Quantum Pass: the hybrid transaction through QoreX", blurb: "The track's requirement: connect QoreX and send a hybrid-signed (secp256k1 + ML-DSA-87) transaction, verified on chain." },
  chain: { title: "On chain: keys, contract and a post-quantum signature verified by the chain", blurb: "Everything here is a transaction or an address you can open on the explorer." },
  product: { title: "The product works, from a browser, on the deployed site", blurb: "Tested against https://qorescope.vercel.app, not just a local build." },
  quality: { title: "Quality: tests, accessibility, honesty", blurb: "What we tested, what we measured, and what we could not do." },
};

export const EVIDENCE: Evidence[] = [
  {
    id: "E-27",
    group: "track",
    title: "The fee for a verdict was paid with the real QoreX extension, in a hybrid transaction the chain verified",
    detail: "bront-1 batch 66, VALID. In QoreX the owner registered the account's post-quantum key, signed the verdict text with ML-DSA-87, and paid the 0.25 QOR fee. The chain emitted pqc_hybrid_verify = verified for it. No test wallet is involved in this one.",
    actor: "qorex",
    check: { kind: "cosmosTx", hash: "3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830", hybrid: true },
    links: [tx("fee tx (hybrid, QoreX)", "3D7408CC7DF50F8D2F384B546B9D0242BB9DB7712ECFFC7465EB0030F6520830"), { label: "verdict feed", href: "/verdicts" }],
  },
  {
    id: "E-28",
    group: "track",
    title: "The Attestations contract verified that QoreX signature on chain and recorded the verdict",
    detail: "The relayer called publish; the contract rebuilt the signed bytes, read the signer's key with pqcKeyStatus, checked the ML-DSA-87 signature with pqcVerify, and only then recorded bront-1 batch 66 as VALID for the owner's QoreX account.",
    actor: "qorex",
    check: { kind: "evmTx", hash: "0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3" },
    links: [tx("verdict contract call (EVM)", "0xec5ac1a6cab2914709845d3d1e35f3dffe6fcfa165aa32d88b2b4d0d57fd96c3"), { label: "contract source", href: gh("contracts/src/Attestations.sol") }],
  },
  {
    id: "E-21",
    group: "track",
    title: "A real QoreX transaction was hybrid-signed and the chain verified both signatures",
    detail: "A 3 QOR transfer sent from the owner's QoreX wallet to the QoreX account used to sign in to Qorescope. The chain emitted pqc_hybrid_verify with status verified (ML-DSA-87 / dilithium5, hybrid mode required).",
    actor: "qorex",
    check: { kind: "cosmosTx", hash: "9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B", hybrid: true },
    links: [tx("transaction", "9A49CFBF990DC063B4BEBB98C883891099941C21F7EA70E58F43713E6BF2EF9B")],
  },
  {
    id: "E-22",
    group: "track",
    title: "Sign-in and watchlist work with the real QoreX extension",
    detail: "Signing in sends no transaction, so there is nothing on chain to link. The signed message is verified against the account's key by the server. Try it: connect QoreX on the watchlist page, star a rollup, reload, and it is still there.",
    actor: "qorex",
    links: [{ label: "open the watchlist", href: "/watchlist" }, { label: "how sign-in is verified", href: gh("apps/web/src/lib/auth-verify.ts") }],
  },
  {
    id: "E-07",
    group: "chain",
    title: "The publisher's ML-DSA-87 key is registered with proof of possession",
    detail: "The account that publishes verdicts has a post-quantum key the chain reads back as possession_proven: true.",
    actor: "service",
    check: { kind: "pqcAccount", address: "qor1xyrrcmv5x5da80jc6nwgfax9e4d8tl4j2zehk7", proven: true },
    links: [tx("registration tx", "CA51DFD19AE4788BEC068595F0BE6B167847355EB6550C7F0D32249EAB38E6FE")],
  },
  {
    id: "E-08",
    group: "chain",
    title: "The publisher's ML-KEM-1024 key is registered (so operators can reply privately)",
    detail: "The key QoreSeal needs to seal a private message to Qorescope.",
    actor: "service",
    check: { kind: "cosmosTx", hash: "0C2A793E3443F1AA30287D2B0A9AD0B2E9867087C99A0AB1D54519F2C6ECA6F5" },
    links: [tx("registration tx", "0C2A793E3443F1AA30287D2B0A9AD0B2E9867087C99A0AB1D54519F2C6ECA6F5")],
  },
  {
    id: "E-09",
    group: "chain",
    title: "The Attestations contract is deployed and calls the post-quantum precompiles",
    detail: "Its runtime code contains the precompile addresses 0x…0a01 (pqcVerify) and 0x…0a02 (pqcKeyStatus). 27 Foundry tests, including a refusal for every way a verdict can be wrong.",
    actor: "service",
    check: { kind: "contract", address: CONTRACT },
    links: [tx("deploy tx", "0xfaf139236e65c7c2ecf9c719760282afaabfd8e154cabe922f6d72ddadf676c1"), { label: "source", href: gh("contracts/src/Attestations.sol") }, { label: "tests", href: gh("contracts/test/Attestations.t.sol") }],
  },
  {
    id: "E-12",
    group: "chain",
    title: "A post-quantum signature is verified on chain, and tampered ones are refused",
    detail: "A VALID verdict signed with ML-DSA-87 was accepted by pqcVerify. One flipped signature byte, a changed batch and a flipped verdict were each refused with BadSignature; a wrong nonce with BadNonce.",
    actor: "service",
    check: { kind: "evmTx", hash: "0x363beed7740ffec14141b8a5bcaf5ead2ccdd4020f087266b7640c8d03e11c82" },
    links: [tx("publish tx", "0x363beed7740ffec14141b8a5bcaf5ead2ccdd4020f087266b7640c8d03e11c82"), { label: "the self-test script", href: gh("scripts/selftest-publish.mjs") }],
  },
  {
    id: "E-11",
    group: "chain",
    title: "The publisher's EVM window is scoped to the contract only",
    detail: "The relayer can call Attestations and nothing else (a scoped window refuses contract creation), limited to 100 transactions and 17,280 blocks.",
    actor: "service",
    check: { kind: "cosmosTx", hash: "8CEC735075DC3DC8DC898B6FA32FC441C5C9446969CE93DAA0F871CE42695063" },
    links: [tx("window tx", "8CEC735075DC3DC8DC898B6FA32FC441C5C9446969CE93DAA0F871CE42695063")],
  },
  {
    id: "E-17",
    group: "chain",
    title: "A verdict goes from browser to chain: signature checked, fee paid, contract verifies (test wallet)",
    detail: "bront-1 batch 65, VALID. Sent by our test stand-in wallet with real keys (not the extension), so the fee payment below is a hybrid transaction signed by the same code QoreX uses.",
    actor: "test-wallet",
    check: { kind: "evmTx", hash: "0x93f17f963d5e5233de64c205057ceb7a350c25c1e5f4bbcb80acc49a7e688b7b" },
    links: [tx("publish tx", "0x93f17f963d5e5233de64c205057ceb7a350c25c1e5f4bbcb80acc49a7e688b7b"), tx("fee tx (hybrid)", "DE14D7449D503EE24718A3EC2A7D6C7A84B825DBB900008D226D3C807D2947F3"), { label: "verdict feed", href: "/verdicts" }],
  },
  {
    id: "E-20",
    group: "chain",
    title: "The same flow works on the deployed site, with the relayer running on Vercel",
    detail: "bront-1 batch 69, VALID. Same stand-in wallet caveat as E-17.",
    actor: "test-wallet",
    check: { kind: "evmTx", hash: "0x365e37655ed1b4c8d0298e5f1b416822e1a2e47cddd17900a33bef82a912cf6e" },
    links: [tx("publish tx", "0x365e37655ed1b4c8d0298e5f1b416822e1a2e47cddd17900a33bef82a912cf6e"), tx("fee tx (hybrid)", "28EFF624B8BF7D17B45CE2E3B2944434AE4B4B7116AA46CA767C9451F49C1614")],
  },
  {
    id: "E-13",
    group: "product",
    title: "Receipt verification and the tamper test work through the product",
    detail: "Open a receipt, see six checks pass against live chain state, change one digit of the state root and watch five of six pass and the chain's own reason appear.",
    actor: "none",
    links: [{ label: "verify bergwacht-1 batch 5", href: "/verify?rollup=bergwacht-1&batch=5" }, { label: "recorded receipts", href: gh("docs/evidence/receipts") }],
  },
  {
    id: "E-06",
    group: "product",
    title: "Every rollup on the chain is rated, with a source for every number",
    detail: "Stage (L2BEAT-style) and a six-part risk rating from published rule set m1; open any rollup to see the reasons and the on-chain source of every input.",
    actor: "none",
    links: [{ label: "the board", href: "/rollups" }, { label: "the method", href: "/method" }],
  },
  {
    id: "E-18",
    group: "product",
    title: "An MCP server and a public API let other tools use the ratings",
    detail: "Five read-only MCP tools over Streamable HTTP, an OpenAPI 3.1 document, README badges, and RFC 9457 errors. Transcripts of real calls are in the repo.",
    actor: "none",
    links: [{ label: "developers", href: "/developers" }, { label: "OpenAPI", href: "/api/openapi.json" }, { label: "MCP transcript (production)", href: gh("docs/evidence/transcripts/mcp-production.txt") }],
  },
  {
    id: "E-14",
    group: "quality",
    title: "The deployed site passes the browser suite every day",
    detail: "more than 40 browser tests against production, run daily in CI; axe reports no serious or critical accessibility problems on every page in light and dark, desktop and phone.",
    actor: "none",
    links: [{ label: "workflow", href: gh(".github/workflows/e2e-production.yml") }, { label: "tests", href: gh("apps/web/e2e") }],
  },
  {
    id: "E-15",
    group: "quality",
    title: "The data is complete, and we say where it is not",
    detail: "50,459 inbox posts archived across every rollup; the only sequence gaps equal the deposit counts. Limits are listed honestly.",
    actor: "none",
    links: [{ label: "limits", href: gh("docs/LIMITS.md") }, { label: "threat model", href: gh("docs/THREAT_MODEL.md") }],
  },
];
