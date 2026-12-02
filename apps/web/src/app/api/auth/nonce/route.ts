import { randomBytes } from "node:crypto";
import { createNonce, db } from "@qorescope/db";
import { z } from "zod";
import { handle } from "@/lib/api";
import { buildMessage, NONCE_TTL_SEC } from "@/lib/auth-logic";
import { readJson } from "@/lib/body";
import { problem } from "@/lib/problem";
import { isQorAddress } from "@/lib/verdict-logic";

/** Step 1 of sign-in: a single-use nonce for this address and the exact message to sign. */
export async function POST(req: Request) {
  return handle(req, { policy: "auth", cache: "no-store", key: "nonce" }, async () => {
    const json = await readJson(req, 2048);
    if (json instanceof Response) return json;
    const p = z.object({ address: z.string().max(100) }).strict().safeParse(json);
    if (!p.success || !isQorAddress(p.data.address)) return problem(400, "bad-address", "Expected a qor1 address");
    const url = new URL(req.url);
    const nonce = randomBytes(12).toString("hex");
    const now = Math.floor(Date.now() / 1000);
    await createNonce(db() as never, nonce, p.data.address, new Date((now + NONCE_TTL_SEC) * 1000));
    return { nonce, message: buildMessage({ host: url.host, origin: url.origin, address: p.data.address, chainId: process.env.QORE_CHAIN_ID ?? "qorechain-diana", nonce, now }) };
  });
}
