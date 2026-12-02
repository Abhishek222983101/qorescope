import "server-only";
import { db, getVerdict, insertDraft, markExpired, markPaid, markPublished, markRefused, markSigned, publishedFor, relayedToday, upsertUser, type VerdictRow } from "@qorescope/db";
import { receiptFor } from "./receipts";
import { verdictText, type VerdictLabel } from "@qorescope/core/verdict";
import { verifyMessageWithChain } from "@qorechain/qoresign/network";
import { z } from "zod";
import { problem } from "./problem";
import { balanceUqor, cfg, chainNow, contractNonce, publishVerdict, publisherAddresses } from "./relayer";
import { checkFeeTx, DRAFT_TTL_SEC, evmFromQor, memoFor, REFUSAL_TEXT } from "./verdict-logic";

const ex = () => db() as never;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

/** The public face of a verdict row: never the signature bytes of a pending draft. */
export function publicVerdict(v: VerdictRow) {
  return {
    id: v.id,
    status: v.status,
    rollupId: v.rollupId,
    batchIndex: v.batchIndex,
    verdict: v.verdict,
    receiptHash: v.receiptHash,
    signer: v.signerQor,
    signerEvm: v.signerEvm,
    nonce: v.nonce,
    issuedAt: v.issuedAt,
    expiresAt: v.expiresAt,
    text: v.text,
    feeTxHash: v.feeTxHash,
    evmTxHash: v.evmTxHash,
    onchainId: v.onchainId,
    blockNumber: v.blockNumber,
    refusal: v.refusal,
    createdAt: v.createdAt,
  };
}

/** The relayer's capacity: checked before a person is asked to pay, and again before relaying. */
async function capacity(): Promise<Response | null> {
  const c = cfg();
  try {
    const pub = await publisherAddresses();
    if ((await balanceUqor(pub.qor)) < c.minBalanceUqor) return problem(503, "relay-paused", "Publishing is paused", "The relayer is low on gas money. Your verdict was not drafted and nothing was charged. Please try again later.", { "retry-after": "3600" });
    if ((await relayedToday(ex())) >= c.dailyCap) return problem(503, "relay-paused", "Publishing is paused for today", "Today's limit on published verdicts has been reached. Nothing was charged. Please try again after 00:00 UTC.", { "retry-after": "3600" });
    return null;
  } catch (e) {
    if ((e as Error).message === "publisher-not-configured") return problem(503, "relay-paused", "Publishing is not available", "The relayer is not configured.");
    return problem(503, "upstream-unavailable", "The chain could not be reached", "Try again in a few seconds.", { "retry-after": "5" });
  }
}

/** Reads the signer's key registration from chain. Null when the chain cannot be reached. */
async function keyState(qor: string): Promise<{ registered: boolean; proven: boolean } | null> {
  try {
    const r = await fetch(`${cfg().rest}/qorechain/pqc/v1/account/${qor}`, { signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return null;
    const b = (await r.json()) as { account?: { possession_proven?: boolean } | null };
    return b.account ? { registered: true, proven: b.account.possession_proven === true } : { registered: false, proven: false };
  } catch {
    return null;
  }
}

const NO_KEY = problem;
const keyProblem = (k: { registered: boolean; proven: boolean }): Response | null => {
  if (!k.registered)
    return NO_KEY(409, "key-not-registered", "This account has no post-quantum key yet", "A QoreX account registers its post-quantum key with its first transaction. Send one small transaction from QoreX (for example from the QoreChain dashboard faucet or a transfer), then try again. Nothing was charged.");
  if (!k.proven)
    return NO_KEY(409, "possession-not-proven", "This account's key has no proof of possession", "The Attestations contract only accepts keys registered with proof of possession (a stricter, safer check). This account's key was registered before that proof existed. Use a QoreX account whose key was registered recently, or create a new QoreX account and send one transaction from it. Nothing was charged.");
  return null;
};

export async function createDraft(i: { rollupId: string; batch: number; address: string }): Promise<Response | { draftId: string; text: string; expiresAt: number; feeUqor: string; feeTo: string; memo: string; signer: { qor: string; evm: string }; verdict: VerdictLabel; receiptHash: string }> {
  let signerEvm: string;
  try {
    signerEvm = evmFromQor(i.address);
  } catch {
    return problem(400, "bad-address", "Not a valid qor1 address");
  }
  if (!cfg().contract) return problem(503, "relay-paused", "Publishing is not available", "The verdict contract is not configured.");
  const cap = await capacity();
  if (cap) return cap;

  const receipt = await receiptFor(i.rollupId, i.batch, false);
  if (receipt instanceof Response) return receipt;

  if (await publishedFor(ex(), i.rollupId, i.batch, signerEvm)) return problem(409, "already-published", "You already published a verdict for this batch", "Each account can publish one verdict per batch.");
  const ks = await keyState(i.address);
  if (!ks) return problem(503, "upstream-unavailable", "The chain could not be reached", "Try again in a few seconds.", { "retry-after": "5" });
  const kp = keyProblem(ks);
  if (kp) return kp;

  const [nonce, now, pub] = await Promise.all([contractNonce(signerEvm), chainNow(), publisherAddresses()]);
  const verdict: VerdictLabel = receipt.valid ? "VALID" : "INVALID";
  const receiptHash = `0x${receipt.receiptHash}`;
  const issuedAt = now;
  const expiresAt = now + DRAFT_TTL_SEC;
  const text = verdictText({ rollupId: i.rollupId, batch: i.batch, verdict, receiptHash, signer: signerEvm, nonce, issuedAt, expiresAt });
  const draftId = await insertDraft(ex(), { rollupId: i.rollupId, batchIndex: i.batch, verdict, receiptHash, signerQor: i.address, signerEvm, nonce: Number(nonce), issuedAt, expiresAt, text });
  return { draftId, text, expiresAt, feeUqor: cfg().feeUqor.toString(), feeTo: pub.qor, memo: memoFor(draftId), signer: { qor: i.address, evm: signerEvm }, verdict, receiptHash };
}

const SignatureSchema = z.object({
  signatureType: z.enum(["ml-dsa-87-hybrid", "secp256k1"]),
  classical: z.object({ keyType: z.string().max(40), publicKey: z.string().max(200), signature: z.string().max(200) }),
  pq: z.object({ algorithmId: z.number().int(), signature: z.string().max(8000) }).optional(),
});

export async function acceptSignature(id: string, body: unknown): Promise<Response | { status: "signed"; feeUqor: string; feeTo: string; memo: string }> {
  const row = await getVerdict(ex(), id);
  if (!row) return problem(404, "draft-not-found", "No such draft");
  if (row.status !== "draft") return problem(409, "wrong-state", "This verdict has already moved on", `It is ${row.status}.`);
  if ((await chainNow()) > row.expiresAt) {
    await markExpired(ex(), id);
    return problem(410, "draft-expired", "This draft expired", "Start again; drafts last 15 minutes.");
  }
  const parsed = z.object({ signature: SignatureSchema }).safeParse(body);
  if (!parsed.success) return problem(400, "bad-signature-shape", "That is not a QoreX message signature", parsed.error.issues[0]?.message);
  const sig = parsed.data.signature;
  if (!sig.pq) return problem(422, "no-pq-signature", "The signature has no post-quantum half", "The verdict needs an ML-DSA-87 signature. Use a QoreX version that supports signArbitrary.");

  let possessionProven: boolean;
  try {
    ({ possessionProven } = await verifyMessageWithChain({ rest: cfg().rest, chainId: cfg().chainId, signer: row.signerQor, data: row.text, signature: sig as never, requirePq: true }));
  } catch (e) {
    const code = String((e as { code?: unknown })?.code ?? "VERIFY_FAILED");
    return problem(422, "bad-signature", "The signature does not verify", `Checked against the key registered on chain for ${row.signerQor}: ${code}. Nothing was charged.`);
  }
  if (!possessionProven) return keyProblem({ registered: true, proven: false }) as Response;
  const hex = Buffer.from(sig.pq.signature, "base64").toString("hex");
  if (hex.length !== 4627 * 2) return problem(422, "bad-signature", "The post-quantum signature has the wrong size", "An ML-DSA-87 signature is 4,627 bytes.");
  if (!(await markSigned(ex(), id, hex))) return problem(409, "wrong-state", "This verdict has already moved on");
  await upsertUser(ex(), row.signerQor, row.signerEvm, true).catch(() => undefined);
  const pub = await publisherAddresses();
  return { status: "signed", feeUqor: cfg().feeUqor.toString(), feeTo: pub.qor, memo: memoFor(id) };
}

/** The transaction as the chain reports it, retrying briefly: a just-broadcast transaction may not be indexed yet. */
async function fetchTx(hash: string): Promise<{ response: Record<string, unknown>; tx: Record<string, unknown> } | null> {
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(`${cfg().rest}/cosmos/tx/v1beta1/txs/${hash}`, { signal: AbortSignal.timeout(8_000) });
      if (r.ok) {
        const b = (await r.json()) as { tx_response?: Record<string, unknown>; tx?: Record<string, unknown> };
        if (b.tx_response && b.tx) return { response: b.tx_response, tx: b.tx };
      }
    } catch {
      /* retry */
    }
    await new Promise((x) => setTimeout(x, 2000));
  }
  return null;
}

export async function acceptFee(id: string, txHashRaw: string): Promise<Response | ReturnType<typeof publicVerdict>> {
  const txHash = txHashRaw.toUpperCase();
  const row = await getVerdict(ex(), id);
  if (!row) return problem(404, "draft-not-found", "No such draft");
  if (row.status === "published") return publicVerdict(row); // idempotent: the same call twice returns the same answer
  if (row.status === "refused") return problem(409, "refused", "This verdict was refused", row.refusal ? REFUSAL_TEXT[row.refusal as keyof typeof REFUSAL_TEXT] ?? row.refusal : undefined);
  if (row.status === "expired") return problem(410, "draft-expired", "This draft expired", "Start again.");
  if (row.status === "draft") return problem(409, "not-signed", "Sign the verdict first", "The fee comes after the signature.");

  if (row.status === "signed") {
    const found = await fetchTx(txHash);
    if (!found) return problem(404, "fee-not-found", "That transaction was not found on chain yet", "Wait a few seconds and try again with the same hash.", { "retry-after": "5" });
    const pub = await publisherAddresses();
    const check = checkFeeTx(found.response, found.tx, { from: row.signerQor, to: pub.qor, minUqor: cfg().feeUqor, memo: memoFor(id), notBefore: row.createdAt });
    if (!check.ok) return problem(422, check.slug, "That payment does not match this verdict", check.detail);
    try {
      if (!(await markPaid(ex(), id, txHash))) return problem(409, "wrong-state", "This verdict has already moved on");
    } catch (e) {
      if ((e as Error).message === "fee-reused") return problem(409, "fee-reused", "That payment was already used", "Each payment covers one verdict.");
      throw e;
    }
  } else if (row.status === "paid" && row.feeTxHash !== txHash) {
    return problem(409, "fee-mismatch", "A different payment is recorded for this verdict");
  }

  // Paid: relay. A refusal is final (and named); an infrastructure failure leaves it paid so the same call can be retried.
  const cap = await capacity();
  if (cap) return cap;
  if ((await chainNow()) > row.expiresAt) {
    await markRefused(ex(), id, "Expired");
    return problem(410, "draft-expired", "The verdict expired before it could be published", `${REFUSAL_TEXT.Expired} Your payment is recorded in transaction ${txHash}.`);
  }
  const out = await publishVerdict({ rollupId: row.rollupId, batch: row.batchIndex, verdict: row.verdict, receiptHash: row.receiptHash, signerEvm: row.signerEvm, nonce: row.nonce, issuedAt: row.issuedAt, expiresAt: row.expiresAt, signatureHex: row.signature! });
  if (!out.ok) {
    if (out.kind === "refused") {
      await markRefused(ex(), id, out.refusal);
      return problem(422, "refused", `The contract refused this verdict: ${out.refusal}`, REFUSAL_TEXT[out.refusal]);
    }
    console.error(JSON.stringify({ evt: "relay-failed", id, message: out.message }));
    return problem(503, "relay-failed", "The verdict could not be published just now", "Your payment is recorded. Press publish again in a few seconds; it will not charge you twice.", { "retry-after": "8" });
  }
  await markPublished(ex(), id, { evmTxHash: out.evmTxHash, onchainId: out.onchainId, blockNumber: out.blockNumber });
  const done = await getVerdict(ex(), id);
  return publicVerdict(done!);
}
