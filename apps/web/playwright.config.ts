import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests of the judge path. They run against a live server (default: a local production build on :3100)
 * and read the real chain, so they are run by hand and by the daily verify-live workflow, not in per-push CI.
 *   BASE_URL=http://localhost:3100 pnpm --filter @qorescope/web e2e
 */
const base = process.env.BASE_URL ?? "http://localhost:3100";
// Against a local server only: give each test process its own source IP, so rate-limit counters kept in Redis by earlier
// runs do not throttle this one. Never sent to production.
const local = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(base);
const fakeIp = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${1 + Math.floor(Math.random() * 250)}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: { baseURL: base, ...(local ? { extraHTTPHeaders: { "x-forwarded-for": fakeIp } } : {}), trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true }, grep: /@mobile/ },
  ],
});
