import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { API_ROUTES } from "../src/lib/api-routes";
import { openapi } from "../src/lib/openapi";

const root = join(__dirname, "../src/app/api");
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : f === "route.ts" ? [join(dir, f)] : []));
}
const files = walk(root).filter((f) => !f.includes("/internal/"));
const fromFiles = files.flatMap((f) => {
  const path = "/api" + f.slice(root.length).replace(/\/route\.ts$/, "").replace(/\[(\w+)\]/g, "{$1}");
  const src = readFileSync(f, "utf8");
  return (["GET", "POST", "PUT", "DELETE"] as const).filter((m) => new RegExp(`export (async )?function ${m}\\b|export const ${m}\\b`).test(src)).map((m) => `${m} ${path}`);
});
const fromTable = API_ROUTES.map((r) => `${r.method} ${r.path}`);

describe("the API table matches the code", () => {
  it("every route file is documented", () => {
    // GET handlers that exist only to answer 405 on the MCP endpoint are not API surface.
    const real = fromFiles.filter((r) => !["GET /api/mcp", "DELETE /api/mcp"].includes(r));
    expect(real.filter((r) => !fromTable.includes(r))).toEqual([]);
  });
  it("every route marked live has a route file", () => {
    const live = API_ROUTES.filter((r) => r.status === "live").map((r) => `${r.method} ${r.path}`);
    expect(live.filter((r) => !fromFiles.includes(r))).toEqual([]);
  });
  it("OpenAPI lists exactly the live routes", () => {
    const doc = openapi("https://x.test");
    const listed = Object.entries(doc.paths).flatMap(([p, m]) => Object.keys(m).map((k) => `${k.toUpperCase()} ${p}`)).sort();
    const live = API_ROUTES.filter((r) => r.status === "live").map((r) => `${r.method} ${r.path}`).sort();
    expect(listed).toEqual(live);
  });
});
