import type { Metadata } from "next";
import { PageHero } from "@/components/landing/PageHero";
import { Eyebrow, Frame } from "@/components/landing/Frame";
import { CodeBlock } from "@/components/scope/CodeBlock";
import { API_ROUTES } from "@/lib/api-routes";

export const metadata: Metadata = {
  title: "Developers",
  description: "The Qorescope JSON API, README badge, MCP server and the keyless pnpm verify check.",
};

const SITE = "https://qorescope.vercel.app";
const CONTRACT = process.env.NEXT_PUBLIC_ATTESTATIONS_ADDRESS;

export default function DevelopersPage() {
  return (
    <>
      <PageHero eyebrow="Developers" title="Build on the rating.">
        A JSON API, a README badge, an MCP server for your AI, and one command that re-checks our claims without keys.
      </PageHero>

      <Frame inner="py-14 md:py-20">
        <Eyebrow>JSON API</Eyebrow>
        <h2 className="font-display max-w-[22ch] text-[34px] leading-[1] md:text-[48px]">Read-only, cached, no key.</h2>
        <p className="mt-4 max-w-[60ch] text-[15px] leading-7 text-muted-foreground">
          Errors use RFC 9457 problem+json. Live checks are rate-limited per IP and answer 429 with Retry-After. Everything else is served from our database, so heavy use never touches the chain.
        </p>
        <div tabIndex={0} role="region" aria-label="API routes" className="mt-8 overflow-x-auto rounded-[8px] border border-hairline focus-visible:outline-2 focus-visible:outline-[var(--signal)]">
          <table className="w-full min-w-[640px] text-left text-[14px]">
            <thead className="border-b border-hairline bg-surface-2/50 text-[12px] text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5 font-medium">Route</th>
                <th className="px-4 py-2.5 font-medium">What it returns</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {API_ROUTES.map((r) => (
                <tr key={r.method + r.path}>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[13px]">
                    <span className="mr-2 text-muted-foreground">{r.method}</span>
                    {r.path}
                  </td>
                  <td className="px-4 py-3 leading-6 text-muted-foreground">{r.what}</td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-[12px]">{r.status === "live" ? <span className="text-[var(--good)]">live</span> : <span className="text-muted-foreground">building</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CodeBlock className="mt-6 max-w-[760px]" label="try it" code={`curl -s ${SITE}/api/v1/rollups | jq '.rollups[] | {id, stage, grade}'`} />
      </Frame>

      <Frame tone="muted" inner="py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>README badge</Eyebrow>
            <h2 className="font-display max-w-[16ch] text-[34px] leading-[1] md:text-[48px]">Show your stage.</h2>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-7 text-muted-foreground">Rollup teams can put their current stage and grade in a README. It updates as the rating changes.</p>
            <CodeBlock className="mt-6" label="markdown" code={`[![Qorescope](${SITE}/api/badge/YOUR-ROLLUP-ID)](${SITE}/rollups/YOUR-ROLLUP-ID)`} />
          </div>
          <div>
            <Eyebrow>MCP server</Eyebrow>
            <h2 className="font-display max-w-[16ch] text-[34px] leading-[1] md:text-[48px]">Ask your AI.</h2>
            <p className="mt-4 max-w-[48ch] text-[15px] leading-7 text-muted-foreground">Read-only tools: list_rollups, get_rollup_risk, verify_receipt, latest_incidents and list_verdicts. Then ask which rollups are safest, and why.</p>
            <CodeBlock className="mt-6" label="mcp config" code={`{\n  "mcpServers": {\n    "qorescope": { "url": "${SITE}/api/mcp" }\n  }\n}`} />
          </div>
        </div>
      </Frame>

      <Frame inner="py-14 md:py-20">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Check us, keyless</Eyebrow>
            <h2 className="font-display max-w-[18ch] text-[34px] leading-[1] md:text-[48px]">One command re-checks our claims.</h2>
            <p className="mt-4 max-w-[52ch] text-[15px] leading-7 text-muted-foreground">
              It re-reads chain state from your machine: the transactions behind each claim, two reference receipts and their tampered copies, the verdict contract&apos;s code, and a sample of our ratings. It needs no keys and prints N of N passed.
            </p>
            <CodeBlock className="mt-6" label="shell" code={"git clone https://github.com/Abhishek222983101/qorescope\ncd qorescope && pnpm install\npnpm verify"} />
          </div>
          <div>
            <Eyebrow>Verdict contract</Eyebrow>
            <h2 className="font-display max-w-[18ch] text-[34px] leading-[1] md:text-[48px]">Checked on chain, not by us.</h2>
            <p className="mt-4 max-w-[52ch] text-[15px] leading-7 text-muted-foreground">
              Attestations rebuilds the signed text, reads the signer&apos;s key status from the pqcKeyStatus precompile, and runs pqcVerify before it stores anything. QoreChain testnet, EVM chain id 9800.
            </p>
            <p className="mt-5 font-mono text-[13px] break-all">
              {CONTRACT ? <span>{CONTRACT}</span> : <span className="text-muted-foreground">Address published here as soon as the contract is deployed.</span>}
            </p>
          </div>
        </div>
      </Frame>
    </>
  );
}
