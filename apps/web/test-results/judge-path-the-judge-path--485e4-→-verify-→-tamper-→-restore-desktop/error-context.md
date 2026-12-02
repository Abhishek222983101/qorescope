# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: judge-path.spec.ts >> the judge path, no wallet >> landing → board → rollup → verify → tamper → restore
- Location: e2e/judge-path.spec.ts:5:3

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByRole('heading', { level: 1 })
Expected: "bergwacht-1"
Timeout: 30000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" getByRole('heading', { level: 1 }) with timeout 30000ms
  - waiting for getByRole('heading', { level: 1 })
    4 × locator resolved to <h1 class="font-display text-[40px] leading-[1] md:text-[52px]">Rollups</h1>
      - unexpected value "Rollups"
    - waiting for "https://qorescope.vercel.app/rollups/bergwacht-1" navigation to finish...
    - navigated to "https://qorescope.vercel.app/rollups/bergwacht-1"

```

```yaml
- link "Skip to content":
  - /url: "#main"
- region "Notifications alt+T"
```

# Test source

```ts
  1   | import AxeBuilder from "@axe-core/playwright";
  2   | import { expect, test } from "@playwright/test";
  3   | 
  4   | test.describe("the judge path, no wallet", () => {
  5   |   test("landing → board → rollup → verify → tamper → restore", async ({ page }) => {
  6   |     await page.goto("/");
  7   |     await expect(page.getByRole("heading", { level: 1 })).toContainText("Every QoreChain rollup");
  8   |     await page.getByRole("link", { name: "Open the board" }).first().click();
  9   |     await expect(page).toHaveURL(/\/rollups$/);
  10  |     await expect(page.getByText(/Showing 27 of 27 rollups/)).toBeVisible();
  11  | 
  12  |     await page.getByRole("link", { name: "bergwacht-1" }).first().click();
> 13  |     await expect(page.getByRole("heading", { level: 1 })).toHaveText("bergwacht-1");
      |                                                           ^ Error: expect(locator).toHaveText(expected) failed
  14  |     await expect(page.getByText("Funds can be lost if")).toBeVisible();
  15  |     await expect(page.getByRole("heading", { name: "Risk analysis" })).toBeVisible();
  16  |     await expect(page.getByRole("img", { name: /^Risk rosette: State validation/ }).first()).toBeVisible();
  17  | 
  18  |     await page.getByRole("link", { name: /Verify the newest batch/ }).click();
  19  |     await expect(page).toHaveURL(/\/verify\?rollup=bergwacht-1&batch=\d+/);
  20  |     const stamp = page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ });
  21  |     await expect(stamp).toBeVisible();
  22  |     await expect(page.getByRole("list", { name: "The six receipt checks" }).getByLabel("passed")).toHaveCount(6);
  23  | 
  24  |     await page.getByRole("button", { name: "Change one digit" }).click();
  25  |     await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();
  26  |     await expect(page.getByText("State root: one digit changed")).toBeVisible();
  27  |     await expect(page.getByText(/The verifier says:/)).toBeVisible();
  28  |     await expect(page.getByLabel("failed").first()).toBeVisible();
  29  | 
  30  |     await page.getByRole("button", { name: "Restore the real receipt" }).click();
  31  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ })).toBeVisible();
  32  |   });
  33  | 
  34  |   test("a deep link checks straight away and the receipt can be downloaded", async ({ page }) => {
  35  |     await page.goto("/verify?rollup=wicketgate-pay&batch=1");
  36  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  37  |     const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download receipt" }).click()]);
  38  |     expect(download.suggestedFilename()).toBe("receipt-wicketgate-pay-1.json");
  39  |   });
  40  | 
  41  |   test("a never-anchored batch is explained, not shown as a failure of the product", async ({ page }) => {
  42  |     await page.goto("/verify?rollup=bergwacht-1&batch=7");
  43  |     await expect(page.getByRole("alert").filter({ hasText: "never anchored" })).toBeVisible();
  44  |   });
  45  | 
  46  |   test("an old batch of a huge layer gets an honest message and a way forward", async ({ page }) => {
  47  |     await page.goto("/verify?rollup=sealed-scouts-1&batch=100");
  48  |     await expect(page.getByRole("alert").filter({ hasText: "Only the newest anchored batch" })).toBeVisible();
  49  |     await page.getByRole("button", { name: /Check the newest anchored batch/ }).click();
  50  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  51  |   });
  52  | 
  53  |   test("pasting a receipt: a real one passes, an edited one fails, junk is explained", async ({ page, request }) => {
  54  |     const real = await (await request.get("/api/v1/receipts/bergwacht-1/5")).json();
  55  |     await page.goto("/verify");
  56  |     await page.getByRole("tab", { name: "Paste a receipt" }).click();
  57  |     const box = page.getByLabel("Settlement receipt (JSON)");
  58  | 
  59  |     await box.fill(JSON.stringify(real.receipt));
  60  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  61  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  62  | 
  63  |     const edited = { ...real.receipt, layerHeight: real.receipt.layerHeight + 1 };
  64  |     await box.fill(JSON.stringify(edited));
  65  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  66  |     await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();
  67  | 
  68  |     await box.fill("{ not json");
  69  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  70  |     await expect(page.getByRole("alert").filter({ hasText: "not valid JSON" })).toBeVisible();
  71  |   });
  72  | });
  73  | 
  74  | test.describe("the board", () => {
  75  |   test("filter, search, sort and the empty state", async ({ page }) => {
  76  |     await page.goto("/rollups");
  77  |     await expect(page.getByText("Showing 27 of 27 rollups")).toBeVisible();
  78  | 
  79  |     await page.getByRole("button", { name: /^Stage 2/ }).click();
  80  |     await expect(page.getByText(/Showing 2 of 27/)).toBeVisible();
  81  |     await page.getByRole("button", { name: /^All/ }).click();
  82  | 
  83  |     await page.getByLabel("Search rollups by name").fill("setoff");
  84  |     await expect(page.getByText(/Showing 1 of 27/)).toBeVisible();
  85  |     await page.getByLabel("Search rollups by name").fill("zzzz-no-such");
  86  |     await expect(page.getByText("No rollup matches these filters.")).toBeVisible();
  87  |     await page.getByRole("button", { name: "Clear filters" }).click();
  88  |     await expect(page.getByText("Showing 27 of 27 rollups")).toBeVisible();
  89  | 
  90  |     await page.getByRole("button", { name: /^Batches/ }).click();
  91  |     const first = await page.locator("tbody tr").first().locator("td").first().innerText();
  92  |     expect(first).toContain("sealed-scouts-1"); // 3,800+ batches: the most
  93  |     await page.getByLabel("Filter by type").selectOption("zk");
  94  |     await expect(page.getByText(/Showing 5 of 27/)).toBeVisible();
  95  |   });
  96  | 
  97  |   test("an unknown rollup is a clean 404 page", async ({ page }) => {
  98  |     await page.goto("/rollups/no-such-rollup");
  99  |     await expect(page.getByRole("heading", { name: "That page doesn't exist." })).toBeVisible();
  100 |   });
  101 | });
  102 | 
  103 | test.describe("public API", () => {
  104 |   test("rollups, health and error shapes", async ({ request }) => {
  105 |     const r = await (await request.get("/api/v1/rollups")).json();
  106 |     expect(r.methodVersion).toBe("m1");
  107 |     expect(r.rollups).toHaveLength(27);
  108 |     expect(Object.keys(r.rollups[0].petals).sort()).toEqual(["da", "exit", "pq", "prop", "seq", "sv"]);
  109 |     const h = await (await request.get("/api/health")).json();
  110 |     expect(h.ok).toBe(true);
  111 |     const bad = await request.get("/api/v1/rollups/NOPE_NOPE");
  112 |     expect(bad.status()).toBe(400);
  113 |     expect(bad.headers()["content-type"]).toBe("application/problem+json");
```