import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests of the judge path. They run against a live server (default: a local production build on :3100)
 * and read the real chain, so they are run by hand and by the daily verify-live workflow, not in per-push CI.
 *   BASE_URL=http://localhost:3100 pnpm --filter @qorescope/web e2e
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3100", trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true }, grep: /@mobile/ },
  ],
});
