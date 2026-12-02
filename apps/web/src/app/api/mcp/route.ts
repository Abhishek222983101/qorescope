import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { TOOLS } from "@/lib/mcp-tools";
import { problem } from "@/lib/problem";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;

/** MCP over Streamable HTTP, stateless: each POST gets its own server. Read-only tools; 30 calls per minute per IP. */
export async function POST(req: Request) {
  const rl = await rateLimit("mcp", `ip:${clientIp(req)}`);
  if (!rl.ok) return problem(429, "rate-limited", "Too many requests", `Limit is ${rl.limit} per minute. Try again in ${rl.retryAfter} seconds.`, { "retry-after": String(rl.retryAfter) });
  if (Number(req.headers.get("content-length") ?? 0) > 64 * 1024) return problem(413, "too-large", "Body too large");

  const server = new McpServer({ name: "qorescope", version: "1.0.0" }, { instructions: "Qorescope is the independent risk monitor for QoreChain rollups. All tools are read-only." });
  for (const [name, t] of Object.entries(TOOLS)) {
    // The tool table is typed per tool; the SDK only needs the shape here.
    server.registerTool(name, { description: t.description, inputSchema: t.inputSchema as never, annotations: { readOnlyHint: true, openWorldHint: false } }, (async (args: never) => (t.run as unknown as (a: never) => Promise<unknown>)(args)) as never);
  }
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } catch (e) {
    console.error(JSON.stringify({ evt: "mcp-error", error: e instanceof Error ? e.message : String(e) }));
    return problem(500, "internal", "Something went wrong on our side");
  }
}

const notAllowed = () => new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed. POST JSON-RPC to this endpoint." }, id: null }), { status: 405, headers: { "content-type": "application/json", allow: "POST" } });
export const GET = notAllowed;
export const DELETE = notAllowed;
