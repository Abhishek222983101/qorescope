/**
 * Browser-side wrapper over the QoreX wallet (`window.qorex.native`), following docs.qorechain.io/qorex/dapp-integration.
 * The page never touches a key: QoreX shows each request, signs with the post-quantum layer, and broadcasts.
 * Client-only: every function reads `window` when called, never at import.
 */
import { MsgSend } from "cosmjs-types/cosmos/bank/v1beta1/tx";

export const CHAIN_ID = "qorechain-diana";
export const INSTALL_URL = "https://chromewebstore.google.com/detail/qorex/cflpnggbnnifibblifgbeobogdpfjpcg";

/** The signature object `signArbitrary` returns (QoreSign message-signing-v1). Sent to the server as is. */
export interface MessageSignature {
  signatureType: "ml-dsa-87-hybrid" | "secp256k1";
  classical: { keyType: string; publicKey: string; signature: string };
  pq?: { algorithmId: number; signature: string };
}

interface Native {
  capabilities?: readonly string[];
  enable(chainId: string): Promise<unknown>;
  getKey(chainId: string): Promise<{ bech32Address: string; name?: string; algo?: string }>;
  signArbitrary?(chainId: string, signer: string, data: string): Promise<MessageSignature>;
  signAndBroadcast?(req: { chainId: string; messages: { typeUrl: string; value: Uint8Array }[]; memo?: string; gasLimit?: number }): Promise<{ txHash: string; code: number; height?: number; shield: string }>;
}

export function native(): Native | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { qorex?: { native?: Native } }).qorex?.native;
}

export const installed = () => native() !== undefined;

/** Capability check, not a version check. Older builds declare none, so fall back to the method's presence. */
export function can(name: "signArbitrary" | "signAndBroadcast"): boolean {
  const n = native();
  if (!n) return false;
  return n.capabilities?.includes(name) === true || typeof n[name] === "function";
}

export async function connect(): Promise<{ address: string; name: string }> {
  const n = native();
  if (!n) throw Object.assign(new Error("QOREX_NOT_INSTALLED"), { code: "NOT_INSTALLED" });
  await n.enable(CHAIN_ID);
  const k = await n.getKey(CHAIN_ID);
  return { address: k.bech32Address, name: k.name ?? "QoreX account" };
}

export async function signText(address: string, text: string): Promise<MessageSignature> {
  const n = native();
  if (!n || !can("signArbitrary") || !n.signArbitrary) throw new Error("This version of QoreX cannot sign messages. Update the extension and try again.");
  return n.signArbitrary(CHAIN_ID, address, text);
}

/** The fee: a bank transfer from the signer to the publisher, with the draft's memo. QoreX adds the hybrid ML-DSA-87 layer. */
export async function payFee(p: { from: string; to: string; uqor: string; memo: string }): Promise<{ txHash: string; code: number; shield: string }> {
  const n = native();
  if (!n || !can("signAndBroadcast") || !n.signAndBroadcast) throw new Error("This version of QoreX cannot send transactions from a website. Update the extension and try again.");
  const value = MsgSend.encode(MsgSend.fromPartial({ fromAddress: p.from, toAddress: p.to, amount: [{ denom: "uqor", amount: p.uqor }] })).finish();
  const res = await n.signAndBroadcast({ chainId: CHAIN_ID, messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value }], memo: p.memo, gasLimit: 400_000 });
  if (res.code !== 0) throw new Error(`The payment was not accepted by the chain (code ${res.code}).`);
  return { txHash: res.txHash, code: res.code, shield: res.shield };
}

/**
 * Registers the account's post-quantum key. A QoreX account's key is registered by its first transaction, so a tiny transfer
 * to itself is enough (0.01 QOR, which stays in the account; only the network fee is spent). QoreX shows it and asks first.
 */
export async function registerKeyTx(address: string): Promise<{ txHash: string }> {
  const n = native();
  if (!n || !can("signAndBroadcast") || !n.signAndBroadcast) throw new Error("This version of QoreX cannot send transactions from a website. Update the extension and try again.");
  const value = MsgSend.encode(MsgSend.fromPartial({ fromAddress: address, toAddress: address, amount: [{ denom: "uqor", amount: "10000" }] })).finish();
  const res = await n.signAndBroadcast({ chainId: CHAIN_ID, messages: [{ typeUrl: "/cosmos.bank.v1beta1.MsgSend", value }], memo: "qorescope:register-key", gasLimit: 400_000 });
  if (res.code !== 0) throw new Error(`The transaction was not accepted by the chain (code ${res.code}).`);
  return { txHash: res.txHash };
}
