import { cn } from "@/lib/utils";

export type Level = "green" | "yellow" | "red" | "none";
export type PetalId = "sv" | "da" | "exit" | "seq" | "prop" | "pq";

/** Clockwise from the top. Names are the plain-word risks shown everywhere else. */
export const PETALS: { id: PetalId; name: string }[] = [
  { id: "sv", name: "State validation" },
  { id: "da", name: "Data availability" },
  { id: "exit", name: "Exit window" },
  { id: "seq", name: "Sequencer failure" },
  { id: "prop", name: "Proposer failure" },
  { id: "pq", name: "Post-quantum settlement" },
];

const FILL: Record<Level, string> = {
  green: "var(--petal-green)",
  yellow: "var(--petal-yellow)",
  red: "var(--petal-red)",
  none: "var(--petal-none)",
};
const WORD: Record<Level, string> = { green: "green", yellow: "yellow", red: "red", none: "not rated" };

function polar(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
}

/** One annular sector, 60° minus a gap. */
function wedge(i: number, r0: number, r1: number, gap: number): string {
  const a0 = -90 + i * 60 + gap / 2;
  const a1 = a0 + 60 - gap;
  const [x0, y0] = polar(r1, a0);
  const [x1, y1] = polar(r1, a1);
  const [x2, y2] = polar(r0, a1);
  const [x3, y3] = polar(r0, a0);
  const f = (n: number) => n.toFixed(2);
  return `M${f(x0)} ${f(y0)} A${r1} ${r1} 0 0 1 ${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)} A${r0} ${r0} 0 0 0 ${f(x3)} ${f(y3)}Z`;
}

/**
 * The six-petal risk rosette (L2BEAT-style). Colour is never the only signal: every wedge has a title, and
 * the full wording sits in the petal panels. Sizes 20 (table), 48 (cards), 160 (rollup header).
 */
export function Rosette({ levels, stage, size = 48, className }: { levels: Partial<Record<PetalId, Level>>; stage?: string; size?: number; className?: string }) {
  const showStage = size >= 40 && stage !== undefined;
  const gap = size < 32 ? 14 : 8;
  const label = `Risk rosette: ${PETALS.map((p) => `${p.name} ${WORD[levels[p.id] ?? "none"]}`).join(", ")}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className={cn("shrink-0", className)}>
      {PETALS.map((p, i) => (
        <path key={p.id} d={wedge(i, size < 32 ? 18 : 24, 48, gap)} fill={FILL[levels[p.id] ?? "none"]}>
          <title>{`${p.name}: ${WORD[levels[p.id] ?? "none"]}`}</title>
        </path>
      ))}
      {showStage && (
        <text x="50" y="50" textAnchor="middle" dominantBaseline="central" className="fill-foreground font-mono" style={{ fontSize: size >= 120 ? 22 : 24, fontWeight: 500 }}>
          {stage === "review" ? "R" : stage}
        </text>
      )}
    </svg>
  );
}
