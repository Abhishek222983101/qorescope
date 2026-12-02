/** The public API surface, shown on /developers. Flip `status` to "live" in the same commit that ships the route. */
export type RouteStatus = "live" | "soon";
export const API_ROUTES: { method: "GET" | "POST"; path: string; what: string; status: RouteStatus }[] = [
  { method: "GET", path: "/api/v1/rollups", what: "Every rollup with stage, grade, six petals, TVS, batches, anchored share, last batch", status: "live" },
  { method: "GET", path: "/api/v1/rollups/{id}", what: "One rollup: rating with reasons and sources, stage gaps, track record, newest receipt", status: "live" },
  { method: "GET", path: "/api/v1/rollups/{id}/batches", what: "Batches, newest first, keyset pagination", status: "live" },
  { method: "GET", path: "/api/v1/rollups/{id}/history", what: "How a rollup's stage and grade changed over time", status: "live" },
  { method: "GET", path: "/api/v1/stats", what: "Counters used on the landing page", status: "live" },
  { method: "GET", path: "/api/v1/incidents", what: "Upheld fraud challenges, with who caught them and how fast", status: "live" },
  { method: "GET", path: "/api/v1/watchers", what: "Accounts that catch fraud, ranked", status: "live" },
  { method: "GET", path: "/api/v1/verdicts", what: "Published post-quantum verdicts with both transaction links", status: "soon" },
  { method: "GET", path: "/api/v1/receipts/{id}/{batch}", what: "Rebuild and verify a settlement receipt: six checks against live chain state", status: "live" },
  { method: "POST", path: "/api/v1/receipts/verify", what: "Verify a receipt you send us (tamper tests, pasted receipts)", status: "live" },
  { method: "GET", path: "/api/badge/{id}", what: "SVG badge: Qorescope · Stage 1 · A", status: "soon" },
  { method: "GET", path: "/api/health", what: "When the indexer last ran, and whether data is fresh", status: "live" },
  { method: "POST", path: "/api/mcp", what: "MCP server: list_rollups, get_rollup_risk, verify_receipt, latest_incidents, list_verdicts", status: "soon" },
];
