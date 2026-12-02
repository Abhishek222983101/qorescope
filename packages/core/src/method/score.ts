import type { Level, Petal, PetalId, Stage } from "./types";

const POINTS: Record<Level, number> = { green: 2, yellow: 1, red: 0, none: 0 };

export function score(petals: Record<PetalId, Petal>): number {
  return (Object.values(petals) as Petal[]).reduce((n, p) => n + POINTS[p.level], 0);
}

/** METHOD §4. Stopped rollups are capped at D; rollups under review show no grade. */
export function grade(s: number, stage: Stage, status: string): "A" | "B" | "C" | "D" | "E" | null {
  if (stage === "review") return null;
  let g: "A" | "B" | "C" | "D" | "E" = s >= 11 ? "A" : s >= 9 ? "B" : s >= 7 ? "C" : s >= 4 ? "D" : "E";
  if (status === "stopped" && (g === "A" || g === "B" || g === "C")) g = "D";
  return g;
}
