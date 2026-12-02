/** Pure rules of sign-in with QoreX (SIWQ-format message), kept free of I/O so each rule is tested exactly. */
import { createSiwqMessage, parseSiwqMessage, parseSiwqTimestamp, type SiwqFields } from "@qorechain/qoresign";

export const NONCE_TTL_SEC = 600;
export const SESSION_TTL_SEC = 7 * 24 * 3600;
export const STATEMENT = "Sign in to Qorescope. This does not send a transaction and costs nothing.";

export function buildMessage(i: { host: string; origin: string; address: string; chainId: string; nonce: string; now: number }): string {
  const f: SiwqFields = {
    domain: i.host,
    scheme: i.origin.startsWith("https") ? "https" : "http",
    address: i.address,
    statement: STATEMENT,
    uri: i.origin,
    version: "1",
    chainId: i.chainId,
    nonce: i.nonce,
    issuedAt: new Date(i.now * 1000).toISOString().replace(/\.\d{3}Z$/, "Z"),
    expirationTime: new Date((i.now + NONCE_TTL_SEC) * 1000).toISOString().replace(/\.\d{3}Z$/, "Z"),
  };
  return createSiwqMessage(f);
}

export type MessageCheck = { ok: true; fields: SiwqFields } | { ok: false; slug: string; detail: string };

/** Everything about a sign-in message that does not need the chain or the database. */
export function checkMessage(message: string, want: { host: string; chainId: string; now: number }): MessageCheck {
  let f: SiwqFields;
  try {
    f = parseSiwqMessage(message);
  } catch {
    return { ok: false, slug: "bad-message", detail: "That is not a sign-in message." };
  }
  if (f.domain !== want.host) return { ok: false, slug: "wrong-domain", detail: "This message was written for a different website." };
  if (f.chainId !== want.chainId) return { ok: false, slug: "wrong-chain", detail: `This message is for ${f.chainId}, not ${want.chainId}.` };
  if (!/^[0-9a-z]{16,64}$/i.test(f.nonce)) return { ok: false, slug: "bad-nonce", detail: "The nonce is not one Qorescope issued." };
  const issued = parseSiwqTimestamp(f.issuedAt);
  const expires = f.expirationTime ? parseSiwqTimestamp(f.expirationTime) : undefined;
  if (issued === undefined || expires === undefined) return { ok: false, slug: "bad-time", detail: "The message has no valid issue and expiry time." };
  if (issued > (want.now + 60) * 1000) return { ok: false, slug: "bad-time", detail: "The message is dated in the future." };
  if (expires <= want.now * 1000) return { ok: false, slug: "expired", detail: "This sign-in request expired. Start again." };
  if (expires - issued > (NONCE_TTL_SEC + 5) * 1000) return { ok: false, slug: "bad-time", detail: "The message is valid for too long." };
  return { ok: true, fields: f };
}

/** A same-origin check for requests that change state: a browser always sends Origin on these. */
export function sameOrigin(origin: string | null, host: string): boolean {
  if (origin === null) return true; // not a browser (curl, scripts): cookies are not attached by a third-party page
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
