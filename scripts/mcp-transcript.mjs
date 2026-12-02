// Calls a Qorescope MCP endpoint with the official MCP client and prints the transcript.
//   node scripts/mcp-transcript.mjs https://qorescope.vercel.app/api/mcp
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const url = process.argv[2] ?? "http://localhost:3100/api/mcp";
const client = new Client({ name: "qorescope-transcript", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(url)));
const out = [`# MCP transcript for ${url}`, `server: ${JSON.stringify(client.getServerVersion())}`];
const { tools } = await client.listTools();
out.push(`\n## tools/list (${tools.length})`, ...tools.map((t) => `- ${t.name}: ${t.description.slice(0, 110)}`));
const call = async (name, args) => {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content[0].text;
  out.push(`\n## tools/call ${name} ${JSON.stringify(args)}${r.isError ? " (error result)" : ""}`, text.length > 1400 ? text.slice(0, 1400) + "\n…(truncated)" : text);
  return r;
};
await call("get_rollup_risk", { id: "bergwacht-1" });
await call("list_rollups", { stage: "2" });
await call("verify_receipt", { id: "bront-1", batch: 65 });
await call("latest_incidents", { limit: 2 });
await call("list_verdicts", { limit: 2 });
await call("get_rollup_risk", { id: "does-not-exist" });
await client.close();
console.log(out.join("\n"));
