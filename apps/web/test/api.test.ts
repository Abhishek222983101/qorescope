import { describe, expect, it, vi } from "vitest";
import { handle, ROLLUP_ID } from "../src/lib/api";
import { problem } from "../src/lib/problem";

const req = (ip = "9.9.9.9") => new Request("https://qorescope.test/api/v1/x", { headers: { "x-forwarded-for": ip } });

describe("problem+json (RFC 9457)", () => {
  it("has the standard members and the right content type", async () => {
    const res = problem(404, "rollup-not-found", "No such rollup", "Nothing called nope.");
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("application/problem+json");
    const body = await res.json();
    expect(body).toMatchObject({ status: 404, title: "No such rollup", detail: "Nothing called nope." });
    expect(body.type).toMatch(/\/problems\/rollup-not-found$/);
  });
});

describe("handle()", () => {
  it("returns JSON with cache and rate-limit headers", async () => {
    const res = await handle(req("1.1.1.1"), {}, async () => ({ ok: true }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("cache-control")).toMatch(/s-maxage=60/);
    expect(res.headers.get("ratelimit-limit")).toBe("120");
  });

  it("passes a Response through and adds rate-limit headers", async () => {
    const res = await handle(req("1.1.1.2"), {}, async () => problem(404, "x", "gone"));
    expect(res.status).toBe(404);
    expect(res.headers.get("ratelimit-remaining")).not.toBeNull();
  });

  it("answers 429 with Retry-After once the window is used up", async () => {
    const results: number[] = [];
    for (let i = 0; i < 7; i++) {
      const r = await handle(req("2.2.2.2"), { policy: "receiptFresh" }, async () => ({}));
      results.push(r.status);
      if (r.status === 429) {
        expect(Number(r.headers.get("retry-after"))).toBeGreaterThan(0);
        expect(r.headers.get("content-type")).toBe("application/problem+json");
      }
    }
    expect(results.slice(0, 5)).toEqual([200, 200, 200, 200, 200]);
    expect(results.slice(5)).toEqual([429, 429]);
  });

  it("limits each client separately", async () => {
    for (let i = 0; i < 6; i++) await handle(req("3.3.3.3"), { policy: "receiptFresh" }, async () => ({}));
    const other = await handle(req("4.4.4.4"), { policy: "receiptFresh" }, async () => ({}));
    expect(other.status).toBe(200);
  });

  it("turns a thrown error into a generic 500 and never leaks its message", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await handle(req("5.5.5.5"), {}, async () => {
      throw new Error("password=hunter2 at /srv/secret/path.ts:12");
    });
    spy.mockRestore();
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).not.toMatch(/hunter2|secret|\.ts/);
    expect(JSON.parse(text).title).toBe("Something went wrong on our side");
  });
});

describe("rollup id validation", () => {
  it.each(["bergwacht-1", "sealed-scouts-1", "rdk-v328-e2e-mwd5v89d", "a"])("accepts %s", (id) => expect(ROLLUP_ID.test(id)).toBe(true));
  it.each(["", "BAD_ID", "-leading", "has space", "a/../b", "x'; drop table rollups;--", "a".repeat(65), "%00"])("rejects %j", (id) => expect(ROLLUP_ID.test(id)).toBe(false));
});
