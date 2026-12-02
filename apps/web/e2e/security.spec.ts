import { expect, test } from "@playwright/test";

test.describe("security headers", () => {
  test("pages carry a strict CSP and the usual hardening headers", async ({ request }) => {
    for (const path of ["/", "/rollups", "/verify", "/proof", "/api/v1/rollups"]) {
      const h = (await request.get(path)).headers();
      expect(h["content-security-policy"], path).toContain("frame-ancestors 'none'");
      expect(h["content-security-policy"], path).toContain("object-src 'none'");
      expect(h["x-content-type-options"], path).toBe("nosniff");
      expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
      expect(h["x-frame-options"], path).toBe("DENY");
    }
  });
  test("the badge can still be embedded by other sites", async ({ request }) => {
    const h = (await request.get("/api/badge/bergwacht-1")).headers();
    expect(h["x-frame-options"]).toBeUndefined();
    expect(h["access-control-allow-origin"]).toBe("*");
  });
  test("no page is broken by the policy: nothing is blocked while browsing the main routes", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (m) => { if (/content security policy|refused to (load|connect|execute|apply)/i.test(m.text())) violations.push(m.text().slice(0, 160)); });
    for (const path of ["/", "/rollups", "/rollups/bergwacht-1", "/verify?rollup=bergwacht-1&batch=5", "/verdicts", "/watchers", "/watchlist", "/proof", "/method", "/developers"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // The page that talks to the chain from the browser must still work under the policy.
      if (path.startsWith("/verify")) await expect(page.getByRole("status", { name: /Valid\./ })).toBeVisible();
    }
    expect(violations).toEqual([]);
  });
});
