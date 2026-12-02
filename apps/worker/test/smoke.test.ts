import { expect, it } from "vitest";
it("worker package resolves core", async () => {
  const core = await import("@qorescope/core");
  expect(core.CHAIN_ID).toBe("qorechain-diana");
});
