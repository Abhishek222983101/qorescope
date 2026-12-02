# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: judge-path.spec.ts >> public API >> rollups, health and error shapes
- Location: e2e/judge-path.spec.ts:114:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Test source

```ts
  20  |     await expect(page.getByText("Funds can be lost if")).toBeVisible();
  21  |     await expect(page.getByRole("heading", { name: "Risk analysis" })).toBeVisible();
  22  |     await expect(page.getByRole("img", { name: /^Risk rosette: State validation/ }).first()).toBeVisible();
  23  | 
  24  |     await page.getByRole("link", { name: /Verify the newest batch/ }).click();
  25  |     await expect(page).toHaveURL(/\/verify\?rollup=bergwacht-1&batch=\d+/);
  26  |     const stamp = page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ });
  27  |     await expect(stamp).toBeVisible();
  28  |     await expect(page.getByRole("list", { name: "The six receipt checks" }).getByLabel("passed")).toHaveCount(6);
  29  | 
  30  |     await page.getByRole("button", { name: "Change one digit" }).click();
  31  |     await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();
  32  |     await expect(page.getByText("State root: one digit changed")).toBeVisible();
  33  |     await expect(page.getByText(/The verifier says:/)).toBeVisible();
  34  |     await expect(page.getByLabel("failed").first()).toBeVisible();
  35  | 
  36  |     await page.getByRole("button", { name: "Restore the real receipt" }).click();
  37  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6 checks pass/ })).toBeVisible();
  38  |   });
  39  | 
  40  |   test("a deep link checks straight away and the receipt can be downloaded", async ({ page }) => {
  41  |     await page.goto("/verify?rollup=wicketgate-pay&batch=1");
  42  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  43  |     const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download receipt" }).click()]);
  44  |     expect(download.suggestedFilename()).toBe("receipt-wicketgate-pay-1.json");
  45  |   });
  46  | 
  47  |   test("a never-anchored batch is explained, not shown as a failure of the product", async ({ page }) => {
  48  |     await page.goto("/verify?rollup=bergwacht-1&batch=7");
  49  |     await expect(page.getByRole("alert").filter({ hasText: "never anchored" })).toBeVisible();
  50  |   });
  51  | 
  52  |   test("an old batch of a huge layer gets an honest message and a way forward", async ({ page }) => {
  53  |     await page.goto("/verify?rollup=sealed-scouts-1&batch=100");
  54  |     await expect(page.getByRole("alert").filter({ hasText: "Only the newest anchored batch" })).toBeVisible();
  55  |     await page.getByRole("button", { name: /Check the newest anchored batch/ }).click();
  56  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  57  |   });
  58  | 
  59  |   test("pasting a receipt: a real one passes, an edited one fails, junk is explained", async ({ page, request }) => {
  60  |     const real = await (await request.get("/api/v1/receipts/bergwacht-1/5")).json();
  61  |     await page.goto("/verify");
  62  |     await page.getByRole("tab", { name: "Paste a receipt" }).click();
  63  |     const box = page.getByLabel("Settlement receipt (JSON)");
  64  | 
  65  |     await box.fill(JSON.stringify(real.receipt));
  66  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  67  |     await expect(page.getByRole("status", { name: /Valid\. 6 of 6/ })).toBeVisible();
  68  | 
  69  |     const edited = { ...real.receipt, layerHeight: real.receipt.layerHeight + 1 };
  70  |     await box.fill(JSON.stringify(edited));
  71  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  72  |     await expect(page.getByRole("status", { name: /Not valid\./ })).toBeVisible();
  73  | 
  74  |     await box.fill("{ not json");
  75  |     await page.getByRole("button", { name: "Verify this receipt" }).click();
  76  |     await expect(page.getByRole("alert").filter({ hasText: "not valid JSON" })).toBeVisible();
  77  |   });
  78  | });
  79  | 
  80  | test.describe("the board", () => {
  81  |   test("filter, search, sort and the empty state", async ({ page, request }) => {
  82  |     const all = ((await (await request.get("/api/v1/rollups")).json()) as { rollups: { stage: string; settlement: string }[] }).rollups;
  83  |     const N = all.length;
  84  |     const stage2 = all.filter((r) => r.stage === "2").length;
  85  |     const zk = all.filter((r) => r.settlement === "zk").length;
  86  |     await page.goto("/rollups");
  87  |     await expect(page.getByText(`Showing ${N} of ${N} rollups`)).toBeVisible();
  88  | 
  89  |     await page.getByRole("button", { name: /^Stage 2/ }).click();
  90  |     await expect(page.getByText(new RegExp(`Showing ${stage2} of ${N}`))).toBeVisible();
  91  |     await page.getByRole("button", { name: /^All/ }).click();
  92  | 
  93  |     await page.getByLabel("Search rollups by name").fill("setoff");
  94  |     await expect(page.getByText(new RegExp(`Showing 1 of ${N}`))).toBeVisible();
  95  |     await page.getByLabel("Search rollups by name").fill("zzzz-no-such");
  96  |     await expect(page.getByText("No rollup matches these filters.")).toBeVisible();
  97  |     await page.getByRole("button", { name: "Clear filters" }).click();
  98  |     await expect(page.getByText(`Showing ${N} of ${N} rollups`)).toBeVisible();
  99  | 
  100 |     await page.getByRole("button", { name: /^Batches/ }).click();
  101 |     const first = await page.locator("tbody tr").first().locator("td").first().innerText();
  102 |     expect(first).toContain("sealed-scouts-1"); // 3,800+ batches: the most
  103 |     await page.getByLabel("Filter by type").selectOption("zk");
  104 |     await expect(page.getByText(new RegExp(`Showing ${zk} of ${N}`))).toBeVisible();
  105 |   });
  106 | 
  107 |   test("an unknown rollup is a clean 404 page", async ({ page }) => {
  108 |     await page.goto("/rollups/no-such-rollup");
  109 |     await expect(page.getByRole("heading", { name: "That page doesn't exist." })).toBeVisible();
  110 |   });
  111 | });
  112 | 
  113 | test.describe("public API", () => {
  114 |   test("rollups, health and error shapes", async ({ request }) => {
  115 |     const r = await (await request.get("/api/v1/rollups")).json();
  116 |     expect(r.methodVersion).toBe("m1");
  117 |     expect(r.rollups.length).toBeGreaterThanOrEqual(27);
  118 |     expect(Object.keys(r.rollups[0].petals).sort()).toEqual(["da", "exit", "pq", "prop", "seq", "sv"]);
  119 |     const h = await (await request.get("/api/health")).json();
> 120 |     expect(h.ok).toBe(true);
      |                  ^ Error: expect(received).toBe(expected) // Object.is equality
  121 |     const bad = await request.get("/api/v1/rollups/NOPE_NOPE");
  122 |     expect(bad.status()).toBe(400);
  123 |     expect(bad.headers()["content-type"]).toBe("application/problem+json");
  124 |   });
  125 | });
  126 | 
  127 | test.describe("accessibility of the new pages", () => {
  128 |   for (const url of ["/rollups", "/rollups/setoff-1", "/rollups/augury-oracle", "/verify", "/verify?rollup=bergwacht-1&batch=5"]) {
  129 |     test(`axe: ${url}`, async ({ page }) => {
  130 |       await page.goto(url);
  131 |       await page.waitForLoadState("networkidle");
  132 |       if (url.includes("batch=")) await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
  133 |       const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  134 |       expect(res.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
  135 |     });
  136 |   }
  137 | });
  138 | 
  139 | test.describe("phones @mobile", () => {
  140 |   test("the board is cards and nothing scrolls sideways", async ({ page, request }) => {
  141 |     const N = await totalRollups(request);
  142 |     await page.goto("/rollups");
  143 |     await expect(page.getByText(new RegExp(`Showing ${N} of ${N}`))).toBeVisible();
  144 |     expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  145 |     await expect(page.getByRole("link", { name: "sealed-scouts-1" }).first()).toBeVisible();
  146 |   });
  147 |   test("verify works on a phone", async ({ page }) => {
  148 |     await page.goto("/verify?rollup=bergwacht-1&batch=5");
  149 |     await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
  150 |     expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  151 |   });
  152 | });
  153 | 
```