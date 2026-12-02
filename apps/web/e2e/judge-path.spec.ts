import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** The chain gains rollups over time, so tests ask the API for the total instead of hardcoding it. */
async function totalRollups(request: import("@playwright/test").APIRequestContext): Promise<number> {
  return ((await (await request.get("/api/v1/rollups")).json()) as { rollups: unknown[] }).rollups.length;
}

test.describe("the judge path, no wallet", () => {
  test("landing → board → rollup → verify → tamper → restore", async ({ page, request }) => {
    const N = await totalRollups(request);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Every QoreChain rollup");
    await page.getByRole("link", { name: "Open the board" }).first().click();
    await expect(page).toHaveURL(/\/rollups$/);
    await expect(page.getByText(new RegExp(`Showing ${N} of ${N} rollups`))).toBeVisible();

    await page.getByRole("link", { name: "bergwacht-1" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("bergwacht-1");
    await expect(page.getByText("Funds can be lost if")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Risk analysis" })).toBeVisible();
    await expect(page.getByRole("img", { name: /^Risk rosette: State validation/ }).first()).toBeVisible();

    await page.getByRole("link", { name: /Verify the newest batch/ }).click();
    await expect(page).toHaveURL(/\/verify\?rollup=bergwacht-1&batch=\d+/);
    const stamp = page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ });
    await expect(stamp).toBeVisible();
    await expect(page.getByRole("list", { name: "The six receipt checks" }).getByLabel("passed")).toHaveCount(6);

    await page.getByRole("button", { name: "Change one digit" }).click();
    await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();
    await expect(page.getByText("State root: one digit changed")).toBeVisible();
    await expect(page.getByText(/The verifier says:/)).toBeVisible();
    await expect(page.getByLabel("failed").first()).toBeVisible();

    await page.getByRole("button", { name: "Restore the real receipt" }).click();
    await expect(page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ })).toBeVisible();
  });

  test("a deep link checks straight away and the receipt can be downloaded", async ({ page }) => {
    await page.goto("/verify?rollup=wicketgate-pay&batch=1");
    await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download receipt" }).click()]);
    expect(download.suggestedFilename()).toBe("receipt-wicketgate-pay-1.json");
  });

  test("a never-anchored batch is explained, not shown as a failure of the product", async ({ page }) => {
    await page.goto("/verify?rollup=bergwacht-1&batch=7");
    await expect(page.getByRole("alert").filter({ hasText: "never anchored" })).toBeVisible();
  });

  test("an old batch of a huge layer gets an honest message and a way forward", async ({ page }) => {
    await page.goto("/verify?rollup=sealed-scouts-1&batch=100");
    await expect(page.getByRole("alert").filter({ hasText: "Only the newest anchored batch" })).toBeVisible();
    await page.getByRole("button", { name: /Check the newest anchored batch/ }).click();
    await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  });

  test("pasting a receipt: a real one passes, an edited one fails, junk is explained", async ({ page, request }) => {
    const real = await (await request.get("/api/v1/receipts/bergwacht-1/5")).json();
    await page.goto("/verify");
    await page.getByRole("tab", { name: "Paste a receipt" }).click();
    const box = page.getByLabel("Settlement receipt (JSON)");

    await box.fill(JSON.stringify(real.receipt));
    await page.getByRole("button", { name: "Verify this receipt" }).click();
    await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();

    const edited = { ...real.receipt, layerHeight: real.receipt.layerHeight + 1 };
    await box.fill(JSON.stringify(edited));
    await page.getByRole("button", { name: "Verify this receipt" }).click();
    await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();

    await box.fill("{ not json");
    await page.getByRole("button", { name: "Verify this receipt" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "not valid JSON" })).toBeVisible();
  });
});

test.describe("the board", () => {
  test("filter, search, sort and the empty state", async ({ page, request }) => {
    const all = ((await (await request.get("/api/v1/rollups")).json()) as { rollups: { stage: string; settlement: string }[] }).rollups;
    const N = all.length;
    const stage2 = all.filter((r) => r.stage === "2").length;
    const zk = all.filter((r) => r.settlement === "zk").length;
    await page.goto("/rollups");
    await expect(page.getByText(`Showing ${N} of ${N} rollups`)).toBeVisible();

    await page.getByRole("button", { name: /^Stage 2/ }).click();
    await expect(page.getByText(new RegExp(`Showing ${stage2} of ${N}`))).toBeVisible();
    await page.getByRole("button", { name: /^All/ }).click();

    await page.getByLabel("Search rollups by name").fill("setoff");
    await expect(page.getByText(new RegExp(`Showing 1 of ${N}`))).toBeVisible();
    await page.getByLabel("Search rollups by name").fill("zzzz-no-such");
    await expect(page.getByText("No rollup matches these filters.")).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect(page.getByText(`Showing ${N} of ${N} rollups`)).toBeVisible();

    await page.getByRole("button", { name: /^Batches/ }).click();
    const first = await page.locator("tbody tr").first().locator("td").first().innerText();
    expect(first).toContain("sealed-scouts-1"); // 3,800+ batches: the most
    await page.getByLabel("Filter by type").selectOption("zk");
    await expect(page.getByText(new RegExp(`Showing ${zk} of ${N}`))).toBeVisible();
  });

  test("an unknown rollup is a clean 404 page", async ({ page }) => {
    await page.goto("/rollups/no-such-rollup");
    await expect(page.getByRole("heading", { name: "That page doesn't exist." })).toBeVisible();
  });
});

test.describe("public API", () => {
  test("rollups, health and error shapes", async ({ request }) => {
    const r = await (await request.get("/api/v1/rollups")).json();
    expect(r.methodVersion).toBe("m1");
    expect(r.rollups.length).toBeGreaterThanOrEqual(27);
    expect(Object.keys(r.rollups[0].petals).sort()).toEqual(["da", "exit", "pq", "prop", "seq", "sv"]);
    const h = await (await request.get("/api/health")).json();
    expect(h.ok).toBe(true);
    const bad = await request.get("/api/v1/rollups/NOPE_NOPE");
    expect(bad.status()).toBe(400);
    expect(bad.headers()["content-type"]).toBe("application/problem+json");
  });
});

test.describe("accessibility of the new pages", () => {
  for (const url of ["/rollups", "/rollups/setoff-1", "/rollups/augury-oracle", "/verify", "/verify?rollup=bergwacht-1&batch=5"]) {
    test(`axe: ${url}`, async ({ page }) => {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      if (url.includes("batch=")) await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
      const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(res.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    });
  }
});

test.describe("phones @mobile", () => {
  test("the board is cards and nothing scrolls sideways", async ({ page, request }) => {
    const N = await totalRollups(request);
    await page.goto("/rollups");
    await expect(page.getByText(new RegExp(`Showing ${N} of ${N}`))).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByRole("link", { name: "sealed-scouts-1" }).first()).toBeVisible();
  });
  test("verify works on a phone", async ({ page }) => {
    await page.goto("/verify?rollup=bergwacht-1&batch=5");
    await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
