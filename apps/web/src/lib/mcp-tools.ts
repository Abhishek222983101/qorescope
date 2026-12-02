import "server-only";
import { z } from "zod";
import { getBoard, getIncidents, getReplay, getRollup, getVerdictFeed } from "./data";
import { ROLLUP_ID } from "./ids";
import { receiptFor } from "./receipts";

/** The five read-only MCP tools. Each returns plain JSON text; nothing here writes or signs. */
type Out = { content: { type: "text"; text: string }[]; isError?: boolean };
const ok = (v: unknown): Out => ({ content: [{ type: "text", text: JSON.stringify(v, null, 2) }] });
const fail = (msg: string): Out => ({ content: [{ type: "text", text: msg }], isError: true });

const id = z.string().regex(ROLLUP_ID).describe("Rollup id, for example bergwacht-1");

export const TOOLS = {
  list_rollups: {
    description: "List every QoreChain rollup Qorescope tracks, with stage (review, 0, 1, 2), grade (A to E), score 0-12 and six risk levels. Optionally filter by stage.",
    inputSchema: { stage: z.enum(["review", "0", "1", "2"]).optional().describe("Only rollups at this stage") },
    run: async (a: { stage?: string }): Promise<Out> => {
      const rows = await getBoard();
      if (!rows) return fail("Data is briefly unavailable. Try again in a moment.");
      return ok(rows.filter((r) => !a.stage || r.stage === a.stage).map((r) => ({ id: r.id, stage: r.stage, grade: r.grade, score: r.score, levels: r.levels, batches: r.batches, incidents: r.upheld, lastBatchAt: r.lastBatchAt })));
    },
  },
  get_rollup_risk: {
    description: "The risk rating of one rollup: stage, grade, six petals each with a plain-language reason, what it lacks for the next stage, and its fraud record.",
    inputSchema: { id },
    run: async (a: { id: string }): Promise<Out> => {
      const d = await getRollup(a.id);
      if (!d) return fail(`Qorescope does not track a rollup called "${a.id}". Call list_rollups for the ids.`);
      const replay = await getReplay(a.id);
      return ok({ id: d.id, reExecution: replay?.summary ?? null, stage: d.stage, grade: d.grade, score: d.score, methodVersion: d.methodVersion, ratedAt: d.ratedAt, petals: d.petals, missingForNext: d.missingForNext, track: d.track, url: `https://qorescope.vercel.app/rollups/${d.id}` });
    },
  },
  verify_receipt: {
    description: "Rebuild a batch's settlement receipt from live QoreChain state and run the six checks (rollup layer binding, state root, on-chain anchor, creator authority, ML-DSA-87 signature, chain binding).",
    inputSchema: { id, batch: z.number().int().min(0).max(1_000_000_000).describe("Batch index") },
    run: async (a: { id: string; batch: number }): Promise<Out> => {
      const r = await receiptFor(a.id, a.batch, false);
      if (r instanceof Response) {
        const p = (await r.json().catch(() => ({}))) as { title?: string; detail?: string };
        return fail(`${p.title ?? "Could not verify"}${p.detail ? `: ${p.detail}` : ""}`);
      }
      return ok({ rollupId: r.rollupId, batchIndex: r.batchIndex, valid: r.valid, checks: r.checks, reason: r.reason, receiptHash: r.receiptHash, checkedAt: r.checkedAt });
    },
  },
  latest_incidents: {
    description: "Upheld fraud challenges across all rollups, newest first, with who caught them, how fast, and the transaction hash.",
    inputSchema: { limit: z.number().int().min(1).max(50).default(10).describe("How many to return") },
    run: async (a: { limit?: number }): Promise<Out> => {
      const rows = await getIncidents(null, a.limit ?? 10);
      return rows ? ok(rows) : fail("Data is briefly unavailable. Try again in a moment.");
    },
  },
  list_verdicts: {
    description: "Post-quantum verdicts people have published on chain about rollup batches, newest first, with the contract call and payment transaction hashes.",
    inputSchema: { rollup: id.optional(), limit: z.number().int().min(1).max(50).default(10) },
    run: async (a: { rollup?: string; limit?: number }): Promise<Out> => {
      const f = await getVerdictFeed(a.rollup ?? null, undefined, a.limit ?? 10);
      return f ? ok(f.items) : fail("Data is briefly unavailable. Try again in a moment.");
    },
  },
} as const;
