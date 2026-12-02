import { describe, expect, it } from "vitest";
import { incidentText, qor, ratingText, sendMessage, spanText } from "../src";

describe("telegram texts", () => {
  it("says which way a rating moved and where to see why", () => {
    const t = ratingText({ rollupId: "bergwacht-1", from: { stage: "1", grade: "A" }, to: { stage: "0", grade: "C" } });
    expect(t).toContain("dropped");
    expect(t).toContain("Stage 1 · A → Stage 0 · C");
    expect(t).toContain("/rollups/bergwacht-1");
    expect(ratingText({ rollupId: "x", from: { stage: "0", grade: "B" }, to: { stage: "1", grade: "A" } })).toContain("moved");
  });
  it("describes a fraud proof with who, how fast, how much and the transaction", () => {
    const t = incidentText({ rollupId: "setoff-1", batchIndex: 12, challenger: "qor1abcdefghijklmnopqrstuvwxyz0123456789ab", incidentKind: "independent", txHash: "ABC123", slashedUqor: "1000000000", secondsToCatch: 10 });
    expect(t).toContain("an outside watcher");
    expect(t).toContain("10 s");
    expect(t).toContain("1,000 QOR slashed");
    expect(t).toContain("/explorer/tx/ABC123");
    expect(incidentText({ rollupId: "r", batchIndex: null, challenger: "q", incidentKind: "drill", txHash: "T", slashedUqor: null, secondsToCatch: 0 })).toMatch(/operator, in a drill.*the same transaction/s);
  });
  it("formats amounts by integer maths", () => {
    expect(qor("1000000")).toBe("1");
    expect(qor("8450000")).toBe("8.45");
    expect(qor("845")).toBe("0");
    expect(qor(null)).toContain("unknown");
    expect(spanText(200)).toBe("3 min");
  });
  it("sendMessage reports Telegram's refusal without ever returning the token", async () => {
    const http = await import("node:http");
    const srv = http.createServer((req, res) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ ok: false, error_code: 403, description: "Forbidden: bot was blocked by the user" })); });
    await new Promise<void>((r) => srv.listen(0, r));
    const port = (srv.address() as { port: number }).port;
    const r = await sendMessage("SECRET:TOKEN", 1, "hi", `http://127.0.0.1:${port}`);
    srv.close();
    expect(r).toMatchObject({ ok: false, gone: true });
    expect(JSON.stringify(r)).not.toContain("SECRET");
  });
});
