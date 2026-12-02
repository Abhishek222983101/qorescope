import { expect, test } from "@playwright/test";
import { addWatch, markWatchSeen, pool, removeWatch } from "@qorescope/db";
import { sql } from "drizzle-orm";
import { classicalKeyFromPrivate, signMessage } from "@qorechain/qoresign";
import { deriveUnifiedAccount } from "@qorechain/sdk";
import { english, generateMnemonic } from "viem/accounts";
import { haveTestAccount, installFakeQorex, loadTestAccount } from "./support/fake-qorex";

/**
 * Sign in with QoreX and the watchlist. The stand-in wallet signs the sign-in message with real keys; the server checks it
 * against the key registered on chain. No transaction is sent. Needs the test key file (skipped where it is absent, e.g. CI).
 */
test.describe("sign in and watchlist", () => {
  test.skip(!haveTestAccount(), "needs the local test key file");
  test.describe.configure({ mode: "serial" });

  test("signed out: the watchlist asks for sign-in and the API says 401", async ({ page, request }) => {
    await page.goto("/watchlist");
    await expect(page.getByRole("heading", { name: "Sign in to keep a watchlist" })).toBeVisible();
    expect((await request.get("/api/auth/me")).status()).toBe(401);
    expect((await request.get("/api/v1/watchlist")).status()).toBe(401);
    expect((await request.put("/api/v1/watchlist/bergwacht-1")).status()).toBe(401);
  });

  test("a forged or foreign session cookie is not a session", async ({ request }) => {
    const bad = await request.get("/api/auth/me", { headers: { cookie: "qs_session=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJxb3IxeCJ9.AAAA" } });
    expect(bad.status()).toBe(401);
    const none = await request.get("/api/auth/me", { headers: { cookie: "qs_session=" } });
    expect(none.status()).toBe(401);
  });

  test("sign-in refuses a bad nonce request, a wrong signature, a replay, and a cross-site call", async ({ request, baseURL }) => {
    const acc = await loadTestAccount();
    expect((await request.post("/api/auth/nonce", { data: { address: "cosmos1abc" } })).status()).toBe(400);
    const n = await (await request.post("/api/auth/nonce", { data: { address: acc.cosmos } })).json();
    expect(n.message).toContain("does not send a transaction");
    expect(n.message).toContain(acc.cosmos);
    // A made-up signature does not verify.
    const fake = { signatureType: "secp256k1", classical: { keyType: "eth_secp256k1", publicKey: "A".repeat(44), signature: "A".repeat(86) } };
    expect((await request.post("/api/auth/verify", { data: { message: n.message, signature: fake } })).status()).toBe(401);
    // A cross-site page cannot make the browser sign someone in.
    expect((await request.post("/api/auth/verify", { data: { message: n.message, signature: fake }, headers: { origin: "https://evil.example" } })).status()).toBe(403);
    expect((await request.post("/api/auth/logout", { headers: { origin: "https://evil.example" } })).status()).toBe(403);
    expect(baseURL).toBeTruthy();
  });

  test("a signed sign-in message works once: replaying it is refused", async ({ request }) => {
    const acc = await loadTestAccount();
    const n = await (await request.post("/api/auth/nonce", { data: { address: acc.cosmos } })).json();
    const signature = signMessage({ chainId: "qorechain-diana", signer: acc.cosmos, data: n.message, classicalKey: classicalKeyFromPrivate(Uint8Array.from(Buffer.from(acc.privateKey.replace(/^0x/, ""), "hex")), "eth_secp256k1"), pqKey: { secretKey: acc.pqc.secretKey } });
    const first = await request.post("/api/auth/verify", { data: { message: n.message, signature } });
    expect(first.status()).toBe(200);
    expect(first.headers()["set-cookie"]).toMatch(/qs_session=.+HttpOnly.+SameSite=Lax/);
    const again = await request.post("/api/auth/verify", { data: { message: n.message, signature } });
    expect(again.status()).toBe(401);
    expect((await again.json()).type).toMatch(/nonce-used$/);
    // A signature over different text (another nonce's message) does not unlock this one.
    const n2 = await (await request.post("/api/auth/nonce", { data: { address: acc.cosmos } })).json();
    expect((await request.post("/api/auth/verify", { data: { message: n2.message, signature } })).status()).toBe(401);
  });

  test("a brand-new wallet with no key on chain can sign in; a forged signature still cannot", async ({ request }) => {
    const fresh = await deriveUnifiedAccount(generateMnemonic(english), 0); // never seen by the chain
    const key = classicalKeyFromPrivate(Uint8Array.from(Buffer.from(fresh.privateKey.replace(/^0x/, ""), "hex")), "eth_secp256k1");
    const n = await (await request.post("/api/auth/nonce", { data: { address: fresh.cosmos } })).json();
    const sig = signMessage({ chainId: "qorechain-diana", signer: fresh.cosmos, data: n.message, classicalKey: key, pqKey: { secretKey: fresh.pqc.secretKey } });
    expect(sig.pq, "the wallet attaches a post-quantum half the chain cannot check").toBeDefined();
    // The same signature over a different message is refused (the classical half is really checked).
    const n2 = await (await request.post("/api/auth/nonce", { data: { address: fresh.cosmos } })).json();
    expect((await request.post("/api/auth/verify", { data: { message: n2.message, signature: sig } })).status()).toBe(401);
    // Someone else's address with this wallet's signature is refused too.
    const other = await deriveUnifiedAccount(generateMnemonic(english), 0);
    const n3 = await (await request.post("/api/auth/nonce", { data: { address: other.cosmos } })).json();
    const sigForOther = signMessage({ chainId: "qorechain-diana", signer: fresh.cosmos, data: n3.message, classicalKey: key, pqKey: { secretKey: fresh.pqc.secretKey } });
    expect((await request.post("/api/auth/verify", { data: { message: n3.message, signature: sigForOther } })).status()).toBe(401);
    // The genuine one works.
    const ok = await request.post("/api/auth/verify", { data: { message: n.message, signature: sig } });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).address).toBe(fresh.cosmos);
  });

  test("sign in with QoreX, star two rollups, reload: they are kept; the changed banner works; sign out clears", async ({ page, request, baseURL }) => {
    const acc = await loadTestAccount();
    await installFakeQorex(page, acc);
    const p = pool();
    try {
      await p.db.execute(sql`delete from watchlist where address = ${acc.cosmos}`);

      await page.goto("/rollups");
      await page.getByRole("button", { name: "Watch bergwacht-1" }).first().click(); // signs in, then watches
      await expect(page.getByRole("button", { name: "Stop watching bergwacht-1" }).first()).toBeVisible({ timeout: 30_000 });
      // The star updates at once; wait for the server to confirm before reloading, or the reload cancels the request.
      const saved = page.waitForResponse((r) => r.url().endsWith("/api/v1/watchlist/bront-1") && r.request().method() === "PUT");
      await page.getByRole("button", { name: "Watch bront-1" }).first().click();
      expect((await saved).status()).toBe(200);
      await expect(page.getByRole("button", { name: "Stop watching bront-1" }).first()).toBeVisible();

      await page.reload();
      await expect(page.getByRole("button", { name: "Stop watching bergwacht-1" }).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Stop watching bront-1" }).first()).toBeVisible();

      await page.goto("/watchlist");
      const list = page.getByRole("list", { name: "Rollups you watch" });
      await expect(list.getByRole("link", { name: "bergwacht-1" })).toBeVisible();
      await expect(list.getByRole("link", { name: "bront-1" })).toBeVisible();

      // Make bront-1 look changed: the person last saw some other rollup's (different) rating.
      const other = await p.db.execute(sql`
        select r.id from ratings r join current_ratings c on c.rollup_id = 'bront-1'
        where r.rollup_id <> 'bront-1' and (r.stage <> c.stage or r.grade is distinct from c.grade or r.score <> c.score) order by r.id limit 1`);
      expect(other.rows.length, "a rating that differs from bront-1's to stand in for what they last saw").toBe(1);
      await p.db.execute(sql`update watchlist set last_seen_rating_id = ${(other.rows[0] as { id: number }).id} where address = ${acc.cosmos} and rollup_id = 'bront-1'`);

      await page.goto("/rollups");
      await expect(page.getByRole("status").filter({ hasText: /changed since your last visit/ })).toBeVisible();
      await page.getByRole("link", { name: "See what changed" }).click();
      await expect(page.getByText(/Changed: was/)).toBeVisible();
      // Having looked, the banner is gone on the next page.
      await page.goto("/rollups");
      await expect(page.getByRole("status").filter({ hasText: /changed since your last visit/ })).toHaveCount(0);

      // The API enforces what the UI shows: unknown rollups, bad ids and cross-site writes are refused.
      const cookies = await page.context().cookies();
      const cookie = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
      expect((await request.put("/api/v1/watchlist/no-such-rollup", { headers: { cookie } })).status()).toBe(404);
      expect((await request.put("/api/v1/watchlist/Bad_Id", { headers: { cookie } })).status()).toBe(400);
      expect((await request.put("/api/v1/watchlist/bergwacht-1", { headers: { cookie, origin: "https://evil.example" } })).status()).toBe(403);
      expect(cookies.find((c) => c.name === "qs_session")).toMatchObject({ httpOnly: true, sameSite: "Lax" });

      // Unstar, then sign out: the session ends.
      await page.goto("/rollups");
      const gone = page.waitForResponse((r) => r.url().endsWith("/api/v1/watchlist/bront-1") && r.request().method() === "DELETE");
      await page.getByRole("button", { name: "Stop watching bront-1" }).first().click();
      expect((await gone).status()).toBe(200);
      await expect(page.getByRole("button", { name: "Watch bront-1" }).first()).toBeVisible();
      await page.getByRole("button", { name: /Signed in/ }).click();
      await expect(page.getByRole("button", { name: /Connect QoreX|Get QoreX/ }).first()).toBeVisible();
      expect((await page.request.get("/api/auth/me")).status()).toBe(401);
      expect(baseURL).toBeTruthy();
    } finally {
      await removeWatch(p.db as never, acc.cosmos, "bergwacht-1");
      await removeWatch(p.db as never, acc.cosmos, "bront-1");
      void addWatch;
      void markWatchSeen;
      await p.end();
    }
  });
});
