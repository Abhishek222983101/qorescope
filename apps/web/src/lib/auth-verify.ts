import { verifyMessageWithChain } from "@qorechain/qoresign/network";

type Sig = Parameters<typeof verifyMessageWithChain>[0]["signature"];
type Verify = typeof verifyMessageWithChain;

/**
 * Checks a sign-in signature against the chain. Signing in proves control of an address, which the classical signature does
 * by itself. If the signature also carries a post-quantum half but the account has no key registered on chain yet (a new
 * wallet registers its key with its first transaction), the post-quantum half cannot be checked, so it is set aside and the
 * classical half alone is verified. Any other failure stays a failure. `verify` is injectable for tests.
 */
export async function verifyLogin(args: { rest: string; chainId: string; signer: string; data: string; signature: Sig }, verify: Verify = verifyMessageWithChain): Promise<{ possessionProven: boolean; classicalOnly: boolean }> {
  try {
    const r = await verify({ ...args, requirePq: false });
    return { possessionProven: r.possessionProven, classicalOnly: false };
  } catch (e) {
    const code = (e as { code?: unknown })?.code;
    const sig = args.signature as { pq?: unknown; classical: unknown };
    if (code !== "KEY_NOT_REGISTERED" || !sig.pq) throw e;
    const r = await verify({ ...args, signature: { signatureType: "secp256k1", classical: sig.classical } as Sig, requirePq: false });
    return { possessionProven: r.possessionProven, classicalOnly: true };
  }
}
