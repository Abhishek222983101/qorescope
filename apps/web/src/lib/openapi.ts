import { API_ROUTES } from "./api-routes";

const PROBLEM = { description: "Error (RFC 9457 problem+json)", content: { "application/problem+json": { schema: { $ref: "#/components/schemas/Problem" } } } };

/** The OpenAPI 3.1 document, generated from the same table the /developers page shows, so the two cannot disagree. */
export function openapi(origin: string) {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const r of API_ROUTES.filter((x) => x.status === "live")) {
    const params = [...r.path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
    (paths[r.path] ??= {})[r.method.toLowerCase()] = {
      summary: r.what,
      operationId: `${r.method.toLowerCase()}_${r.path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "")}`,
      ...(params.length ? { parameters: params } : {}),
      responses: { "200": { description: "OK" }, "400": PROBLEM, "404": PROBLEM, "429": PROBLEM },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "Qorescope API", version: "1.0.0", description: "Independent risk ratings, settlement-receipt checks and post-quantum verdicts for QoreChain rollups. Public, read-only unless noted. Errors are RFC 9457 problem documents.", license: { name: "MIT", url: "https://opensource.org/licenses/MIT" } },
    servers: [{ url: origin }],
    paths,
    components: { schemas: { Problem: { type: "object", required: ["type", "title", "status"], properties: { type: { type: "string" }, title: { type: "string" }, status: { type: "integer" }, detail: { type: "string" } } } } },
  };
}
