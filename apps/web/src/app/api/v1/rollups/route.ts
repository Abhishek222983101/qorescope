import { handle } from "@/lib/api";
import { getBoard, getHealth } from "@/lib/data";
import { problem } from "@/lib/problem";

export async function GET(req: Request) {
  return handle(req, {}, async () => {
    const [rows, h] = await Promise.all([getBoard(), getHealth()]);
    if (!rows) return problem(503, "data-unavailable", "Data is briefly unavailable", "Try again in a moment.");
    return {
      asOf: h?.lastIndexedAt ?? null,
      methodVersion: "m1",
      rollups: rows.map((r) => ({
        id: r.id,
        status: r.status,
        settlement: r.settlement,
        stage: r.stage,
        grade: r.grade,
        score: r.score,
        petals: r.levels,
        tvsUqor: r.tvsUqor,
        batches: r.batches,
        anchoredRecent: r.anchoredRecent,
        windowBatches: r.windowBatches,
        lastBatchAt: r.lastBatchAt,
        incidents: r.upheld,
        independentIncidents: r.independent,
        withdrawalsPaid: r.withdrawalsPaid,
      })),
    };
  });
}
