import { verifyMessageWithChain } from "@qorechain/qoresign/network";
import { consumeNonce, db, upsertUser } from "@qorescope/db";
import { z } from "zod";
import { handle } from "@/lib/api";
import { checkMessage, sameOrigin } from "@/lib/auth-logic";
import { readJson } from "@/lib/body";
import { problem } from "@/lib/problem";
import { issueSession, sessionCookie } from "@/lib/session";
import { evmFromQor } from "@/lib/verdict-logic";

export const maxDuration = 30;
const Sig = z.object({
  signatureType: z.enum(["ml-dsa-87-hybrid", "secp256k1"]),
  classical: z.object({ keyType: z.string().max(40), publicKey: z.string().max(200), signature: z.string().max(200) }),
  pq: z.object({ algorithmId: z.number().int(), signature: z.string().max(8000) }).optional(),
});

/** Step 2 of sign-in: check the message, check the signature against the key on chain, spend the nonce, set the cookie. */
export async function POST(req: Request) {
  return handle(req, { policy: "auth", cache: "no-store", key: "verify" }, async () => {
    const url = new URL(req.url);
    if (!sameOrigin(req.headers.get("origin"), url.host)) return problem(403, "bad-origin", "Cross-site request refused");
    const json = await readJson(req, 16 * 1024);
    if (json instanceof Response) return json;
    const p = z.object({ message: z.string().max(2000), signature: Sig }).strict().safeParse(json);
    if (!p.success) return problem(400, "bad-request", "Expected a message and a signature");

    const chainId = process.env.QORE_CHAIN_ID ?? "qorechain-diana";
    const c = checkMessage(p.data.message, { host: url.host, chainId, now: Math.floor(Date.now() / 1000) });
    if (!c.ok) return problem(400, c.slug, "Sign-in refused", c.detail);
    const address = c.fields.address;
    let evm: string;
    try {
      evm = evmFromQor(address);
    } catch {
      return problem(400, "bad-address", "Not a valid qor1 address");
    }

    let possessionProven = false;
    try {
      ({ possessionProven } = await verifyMessageWithChain({ rest: process.env.QORE_REST_URL ?? "https://api-testnet.qore.host", chainId, signer: address, data: p.data.message, signature: p.data.signature as never, requirePq: false }));
    } catch (e) {
      return problem(401, "bad-signature", "The signature does not verify", `Checked against the key for ${address}: ${String((e as { code?: unknown })?.code ?? "VERIFY_FAILED")}.`);
    }
    if (!(await consumeNonce(db() as never, c.fields.nonce, address))) return problem(401, "nonce-used", "This sign-in request was already used or has expired", "Start again.");

    await upsertUser(db() as never, address, evm, possessionProven || null).catch(() => undefined);
    const token = await issueSession(address);
    return new Response(JSON.stringify({ address }), { headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": sessionCookie(token, url.protocol === "https:") } });
  });
}
