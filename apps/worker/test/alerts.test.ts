import { describe, expect, it, vi } from "vitest";
import { dispatchAlerts, type AlertDeps } from "../src/alerts";

const rating = (chatId: number, id: number) => ({ chatId, event: { kind: "rating" as const, key: `rating:${id}`, at: 1, rollupId: "bergwacht-1", from: { stage: "1", grade: "A", score: 11 }, to: { stage: "0", grade: "C", score: 5 } } });
const incident = (chatId: number) => ({ chatId, event: { kind: "incident" as const, key: "incident:T:0", at: 1, rollupId: "setoff-1", batchIndex: 3, challenger: "qor1x", incidentKind: "independent", txHash: "T", slashedUqor: "1000000000", secondsToCatch: 4 } });

function setup(pending: ReturnType<typeof rating>[] | ReturnType<typeof incident>[], claimed: Set<string> = new Set()) {
  const deps: AlertDeps = {
    pendingAlerts: vi.fn(async () => pending as never),
    claimAlert: vi.fn(async (_db, chat: number, key: string) => (claimed.has(`${chat}:${key}`) ? false : (claimed.add(`${chat}:${key}`), true))),
    releaseAlert: vi.fn(async (_db, chat: number, key: string) => void claimed.delete(`${chat}:${key}`)),
    unlinkChat: vi.fn(async () => true),
  };
  return { deps, claimed };
}

describe("dispatchAlerts", () => {
  it("sends each pending alert once, with the right text", async () => {
    const { deps } = setup([rating(1, 10), incident(1) as never]);
    const send = vi.fn(async (_t: string, _c: number, _x: string) => ({ ok: true }));
    const r = await dispatchAlerts({} as never, "tok", send, deps);
    expect(r).toMatchObject({ pending: 2, sent: 2, failed: 0 });
    expect(send.mock.calls[0]![2]).toMatch(/dropped.*Stage 1 · A → Stage 0 · C/s);
    expect(send.mock.calls[1]![2]).toMatch(/fraud proven on setoff-1, batch 3/);
  });
  it("never sends the same event to the same chat twice, even on an overlapping run", async () => {
    const claimed = new Set<string>();
    const a = setup([rating(1, 10)], claimed);
    const send = vi.fn(async (_t: string, _c: number, _x: string) => ({ ok: true }));
    await dispatchAlerts({} as never, "tok", send, a.deps);
    const b = setup([rating(1, 10)], claimed);
    const r = await dispatchAlerts({} as never, "tok", send, b.deps);
    expect(send).toHaveBeenCalledTimes(1);
    expect(r.sent).toBe(0);
  });
  it("a refused send is released so the next run retries it", async () => {
    const { deps, claimed } = setup([rating(1, 10)]);
    const r = await dispatchAlerts({} as never, "tok", async () => ({ ok: false, error: "500 try later" }), deps);
    expect(r).toMatchObject({ sent: 0, failed: 1, unlinked: 0 });
    expect(claimed.size).toBe(0);
  });
  it("a chat that blocked the bot is unlinked and the alert is not retried", async () => {
    const { deps, claimed } = setup([rating(1, 10)]);
    const r = await dispatchAlerts({} as never, "tok", async () => ({ ok: false, error: "403 blocked", gone: true }), deps);
    expect(r.unlinked).toBe(1);
    expect(deps.unlinkChat).toHaveBeenCalledWith({}, 1);
    expect(claimed.size).toBe(1);
  });
  it("without a token nothing is sent and nothing is claimed", async () => {
    const { deps } = setup([rating(1, 10)]);
    const send = vi.fn(async (_t: string, _c: number, _x: string) => ({ ok: true }));
    const r = await dispatchAlerts({} as never, undefined, send, deps);
    expect(r).toMatchObject({ pending: 1, sent: 0 });
    expect(send).not.toHaveBeenCalled();
    expect(deps.claimAlert).not.toHaveBeenCalled();
  });
  it("one chat failing does not stop the others", async () => {
    const { deps } = setup([rating(1, 10), rating(2, 10)]);
    const send = vi.fn(async (_t: string, chat: number) => (chat === 1 ? { ok: false, error: "x" } : { ok: true }));
    const r = await dispatchAlerts({} as never, "tok", send, deps);
    expect(r).toMatchObject({ sent: 1, failed: 1 });
  });
});
