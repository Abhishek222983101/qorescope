import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { addressForChat, pool, unlinkChat } from "@qorescope/db";
import { sql } from "drizzle-orm";
import { haveTestAccount, installFakeQorex, loadTestAccount } from "./support/fake-qorex";

const secretFile = join(process.env.QS_KEYS_DIR ?? join(homedir(), ".config", "qorescope"), "telegram-webhook-secret");
const secret = (() => { try { return readFileSync(secretFile, "utf8").trim(); } catch { return ""; } })();
const WEBHOOK = "/api/internal/telegram/webhook";
const update = (chat: number, text: string, type = "private") => ({ update_id: Math.floor(Math.random() * 1e9), message: { message_id: 1, date: 1, chat: { id: chat, type }, text } });

test.describe("telegram alerts", () => {
  test("the public Atom feed lists rating changes and fraud proofs", async ({ request }) => {
    const r = await request.get("/api/v1/feed");
    expect(r.headers()["content-type"]).toContain("application/atom+xml");
    const xml = await r.text();
    expect(xml).toContain("<feed");
    expect(xml).toMatch(/<entry>/);
    expect(xml).toContain("Fraud proven on");
    expect(xml).not.toMatch(/<script|undefined|NaN/);
  });

  test("the webhook refuses anyone who does not hold the secret", async ({ request }) => {
    expect((await request.post(WEBHOOK, { data: update(1, "/help") })).status()).toBe(401);
    expect((await request.post(WEBHOOK, { data: update(1, "/help"), headers: { "x-telegram-bot-api-secret-token": "wrong" } })).status()).toBe(401);
    expect((await request.post(WEBHOOK, { data: update(1, "/help"), headers: { "x-telegram-bot-api-secret-token": "x".repeat(64) } })).status()).toBe(401);
  });

  test("alerts need a sign-in to set up", async ({ request }) => {
    expect((await request.get("/api/v1/telegram")).status()).toBe(401);
    expect((await request.post("/api/v1/telegram/link")).status()).toBe(401);
    expect((await request.delete("/api/v1/telegram")).status()).toBe(401);
  });

  test.describe("with a signed-in person", () => {
    test.skip(!haveTestAccount() || !secret, "needs the local test key file and the webhook secret");
    test.describe.configure({ mode: "serial" });
    const CHAT = 999000111;
    const OTHER = 999000222;

    test("sign in, get a link, press Start (the webhook), see Connected, turn it off", async ({ page }) => {
      const acc = await loadTestAccount();
      const p = pool();
      await installFakeQorex(page, acc);
      const hook = (chat: number, text: string) => page.request.post(WEBHOOK, { data: update(chat, text), headers: { "x-telegram-bot-api-secret-token": secret } });
      try {
        await unlinkChat(p.db as never, CHAT);
        await unlinkChat(p.db as never, OTHER);
        await p.db.execute(sql`delete from telegram_links where address = ${acc.cosmos}`);

        await page.goto("/watchlist");
        await page.getByRole("button", { name: "Sign in with QoreX" }).click();
        await expect(page.getByRole("heading", { name: "Alerts in Telegram" })).toBeVisible({ timeout: 30_000 });
        await expect(page.getByRole("button", { name: "Connect Telegram" })).toBeVisible();

        const status = await (await page.request.get("/api/v1/telegram")).json();
        expect(status).toMatchObject({ enabled: true, bot: "qorescope_alerts_bot", linked: false });
        const link = await (await page.request.post("/api/v1/telegram/link")).json();
        expect(link.url).toMatch(/^https:\/\/t\.me\/qorescope_alerts_bot\?start=[A-Za-z0-9_-]{20,}$/);
        const code = new URL(link.url).searchParams.get("start")!;

        // A malformed code and a made-up code link nothing.
        expect((await hook(CHAT, "/start short")).status()).toBe(200);
        expect((await hook(CHAT, "/start AAAAAAAAAAAAAAAAAAAAAAAA")).status()).toBe(200);
        expect((await (await page.request.get("/api/v1/telegram")).json()).linked).toBe(false);

        // The real code links the chat, once.
        expect((await hook(CHAT, `/start ${code}`)).status()).toBe(200);
        expect((await (await page.request.get("/api/v1/telegram")).json()).linked).toBe(true);
        expect(await addressForChat(p.db as never, CHAT)).toBe(acc.cosmos);
        expect((await hook(OTHER, `/start ${code}`)).status()).toBe(200); // replay from another chat
        expect(await addressForChat(p.db as never, OTHER)).toBeNull();
        expect(await addressForChat(p.db as never, CHAT)).toBe(acc.cosmos);

        await page.reload();
        await expect(page.getByText(/Connected\. @qorescope_alerts_bot will message you/)).toBeVisible();

        await page.getByRole("button", { name: "Turn alerts off" }).click();
        await expect(page.getByRole("button", { name: "Connect Telegram" })).toBeVisible();
        expect(await addressForChat(p.db as never, CHAT)).toBeNull();

        // /stop from a chat that is not connected is harmless.
        expect((await hook(OTHER, "/stop")).status()).toBe(200);
        // Group chats and junk are ignored.
        expect((await page.request.post(WEBHOOK, { data: update(CHAT, "/list", "group"), headers: { "x-telegram-bot-api-secret-token": secret } })).status()).toBe(200);
        expect((await page.request.post(WEBHOOK, { data: { nonsense: true }, headers: { "x-telegram-bot-api-secret-token": secret } })).status()).toBe(200);
      } finally {
        await unlinkChat(p.db as never, CHAT);
        await unlinkChat(p.db as never, OTHER);
        await p.db.execute(sql`delete from telegram_codes where address = ${acc.cosmos}`);
        await p.db.execute(sql`delete from telegram_links where address = ${acc.cosmos}`);
        await p.end();
      }
    });
  });
});
