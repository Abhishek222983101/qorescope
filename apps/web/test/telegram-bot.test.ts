import { describe, expect, it } from "vitest";
import { handleUpdate, type BotDeps } from "../src/lib/telegram-bot";

function deps(over: Partial<BotDeps> = {}) {
  const sent: string[] = [];
  const d: BotDeps = {
    redeem: async (code) => (code === "GOODCODEGOODCODE1234" ? "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh" : null),
    addressFor: async (id) => (id === 7 ? "qor1z226adyst9knn3llm53jvk6f0kwhn5tmfkhvuh" : null),
    watched: async () => [{ rollupId: "bergwacht-1", stage: "1", grade: "A" }, { rollupId: "augury-oracle", stage: "review", grade: null }],
    unlink: async (id) => id === 7,
    send: async (_c, t) => void sent.push(t),
    ...over,
  };
  return { d, sent };
}
const msg = (text: string, id = 7, type = "private") => ({ message: { chat: { id, type }, text } });

describe("telegram bot", () => {
  it("links a chat with a good code and says what happens next", async () => {
    const { d, sent } = deps();
    const r = await handleUpdate(msg("/start GOODCODEGOODCODE1234"), d);
    expect(r.handled).toBe(true);
    expect(sent[0]).toMatch(/Connected to qor1z226ad/);
    expect(sent[0]).toMatch(/2 watched rollups/);
  });
  it("explains an expired or used code, and a malformed one, and never links", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start AAAAAAAAAAAAAAAAAAAA"), d);
    await handleUpdate(msg("/start x"), d);
    expect(sent[0]).toMatch(/expired or was already used/);
    expect(sent[1]).toMatch(/not valid/);
  });
  it("/start without a code shows how to begin", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/start"), d);
    expect(sent[0]).toMatch(/Sign in with QoreX/);
  });
  it("/list shows watched rollups, or asks to connect first", async () => {
    const a = deps();
    await handleUpdate(msg("/list"), a.d);
    expect(a.sent[0]).toMatch(/bergwacht-1: Stage 1, A/);
    expect(a.sent[0]).toMatch(/augury-oracle: under review/);
    const b = deps();
    await handleUpdate(msg("/list", 99), b.d);
    expect(b.sent[0]).toMatch(/not connected/);
  });
  it("/stop turns alerts off, and says so when there was nothing to turn off", async () => {
    const a = deps();
    await handleUpdate(msg("/stop"), a.d);
    expect(a.sent[0]).toMatch(/Alerts are off/);
    const b = deps();
    await handleUpdate(msg("/stop", 99), b.d);
    expect(b.sent[0]).toMatch(/nothing to turn off/);
  });
  it("accepts commands addressed to the bot by name", async () => {
    const { d, sent } = deps();
    await handleUpdate(msg("/list@qorescope_alerts_bot"), d);
    expect(sent[0]).toMatch(/You watch 2 rollups/);
  });
  it("ignores group chats, empty updates and non-messages; answers unknown text politely", async () => {
    const { d, sent } = deps();
    expect((await handleUpdate(msg("/list", 7, "group"), d)).handled).toBe(false);
    expect((await handleUpdate({}, d)).handled).toBe(false);
    expect((await handleUpdate({ message: { chat: { id: 7, type: "private" } } }, d)).handled).toBe(false);
    expect(sent).toHaveLength(0);
    await handleUpdate(msg("hello there"), d);
    expect(sent[0]).toMatch(/only understand/);
  });
});
