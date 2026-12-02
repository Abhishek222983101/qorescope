import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { isQorAddress } from "./verdict-logic";
import { SESSION_TTL_SEC } from "./auth-logic";

export const COOKIE = "qs_session";

const key = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("session-not-configured");
  return new TextEncoder().encode(s);
};

export async function issueSession(address: string): Promise<string> {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(address).setIssuedAt().setExpirationTime(`${SESSION_TTL_SEC}s`).sign(key());
}

export function sessionCookie(token: string, secure: boolean): string {
  return `${COOKIE}=${token}; Path=/; Max-Age=${SESSION_TTL_SEC}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}
export const clearCookie = (secure: boolean) => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;

/** The signed-in address from the request's cookie, or null. A bad, expired or forged token is simply "not signed in". */
export async function sessionAddress(req: Request): Promise<string | null> {
  const raw = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw, key(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" && isQorAddress(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}
