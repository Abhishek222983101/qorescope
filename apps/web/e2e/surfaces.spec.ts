import { expect, test } from "@playwright/test";

test.describe("verdicts, watchers, badge, MCP, OpenAPI", () => {
  test("the verdict feed lists a published verdict with both transaction links", async ({ page }) => {
    await page.goto("/verdicts");
    await expect(page.getByRole("heading", { name: "Signed verdicts", level: 1 })).toBeVisible();
    const region = page.getByRole("region", { name: "Published verdicts" });
    await expect(region.getByRole("link", { name: "verdict tx" }).first()).toHaveAttribute("href", /dashboard\.qorechain\.io\/explorer\/tx\/0x[0-9a-f]{64}/i);
    await expect(region.getByRole("link", { name: "payment tx" }).first()).toBeVisible();
    await expect(region.getByRole("link", { name: "Re-check" }).first()).toHaveAttribute("href", /\/verify\?rollup=.+&batch=\d+/);
  });

  test("watchers shows the leaderboard and every incident", async ({ page }) => {
    await page.goto("/watchers");
    await expect(page.getByRole("heading", { name: "Watchers", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Upheld fraud challenges" })).toBeVisible();
  });

  test("the sidebar reaches both new pages", async ({ page }) => {
    await page.goto("/rollups");
    const nav = page.getByRole("navigation").first();
    await nav.getByRole("link", { name: "Signed verdicts" }).click();
    await expect(page).toHaveURL(/\/verdicts$/);
    await nav.getByRole("link", { name: "Watchers" }).click();
    await expect(page).toHaveURL(/\/watchers$/);
  });

  test("a rollup page offers a working badge and copyable snippets", async ({ page, request }) => {
    await page.goto("/rollups/bergwacht-1#badge");
    await expect(page.getByRole("img", { name: /Qorescope rating badge for bergwacht-1/ })).toBeVisible();
    await expect(page.getByText("[![Qorescope: bergwacht-1]")).toBeVisible();
    const r = await request.get("/api/badge/bergwacht-1");
    expect(r.headers()["content-type"]).toContain("image/svg+xml");
    expect(await r.text()).toMatch(/Stage [012] · [A-E]|under review/);
    expect((await request.get("/api/badge/no-such-rollup")).status()).toBe(404);
    expect((await request.get("/api/badge/Bad_Id")).status()).toBe(400);
  });

  test("OpenAPI describes the live routes", async ({ request }) => {
    const j = await (await request.get("/api/openapi.json")).json();
    expect(j.openapi).toBe("3.1.0");
    for (const p of ["/api/v1/rollups", "/api/v1/verdicts", "/api/mcp", "/api/badge/{id}"]) expect(j.paths[p], p).toBeDefined();
  });

  test("MCP lists five tools and answers a rating question", async ({ request }) => {
    const h = { "content-type": "application/json", accept: "application/json, text/event-stream" };
    const list = await (await request.post("/api/mcp", { headers: h, data: { jsonrpc: "2.0", id: 1, method: "tools/list" } })).json();
    expect(list.result.tools.map((t: { name: string }) => t.name).sort()).toEqual(["get_rollup_risk", "latest_incidents", "list_rollups", "list_verdicts", "verify_receipt"]);
    const call = await (await request.post("/api/mcp", { headers: h, data: { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_rollup_risk", arguments: { id: "bergwacht-1" } } } })).json();
    expect(JSON.parse(call.result.content[0].text)).toMatchObject({ id: "bergwacht-1", methodVersion: "m1" });
    const bad = await (await request.post("/api/mcp", { headers: h, data: { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_rollup_risk", arguments: { id: "NOPE!" } } } })).json();
    expect(bad.result?.isError === true || bad.error !== undefined).toBe(true);
    expect((await request.get("/api/mcp")).status()).toBe(405);
  });

  test("the verdicts API validates its query", async ({ request }) => {
    expect((await request.get("/api/v1/verdicts?limit=0")).status()).toBe(400);
    expect((await request.get("/api/v1/verdicts?rollup=BAD")).status()).toBe(400);
    expect((await request.get("/api/v1/verdicts?limit=5")).status()).toBe(200);
  });

  test("independent re-execution: the API and the rollup page agree, and the batch table shows it", async ({ page, request }) => {
    const r = await (await request.get("/api/v1/rollups/bergwacht-1/replay")).json();
    expect(r.rollupId).toBe("bergwacht-1");
    expect(r.summary.match).toBeGreaterThan(0);
    expect(r.summary.diff).toBe(0); // an honest rollup replays to the roots it recorded
    expect(r.batches.length).toBeGreaterThan(0);
    expect(r.batches[0]).toHaveProperty("computedStateRoot");
    expect((await request.get("/api/v1/rollups/Bad_Id/replay")).status()).toBe(400);
    await page.goto("/rollups/bergwacht-1#replay");
    await expect(page.getByRole("heading", { name: "Independent re-execution" })).toBeVisible();
    await expect(page.getByText(/re-execute to exactly the roots the chain recorded|re-execute to the recorded roots/)).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Re-executed" })).toBeVisible();
    await expect(page.getByText("matches").first()).toBeVisible();
  });

  test("landing links to the new pages resolve", async ({ request }) => {
    for (const p of ["/verdicts", "/watchers"]) expect((await request.get(p)).status(), p).toBe(200);
  });
});
