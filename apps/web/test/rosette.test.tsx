import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GradePill, StageBadge } from "../src/components/scope/badges";
import { Rosette, PETALS } from "../src/components/scope/Rosette";

const levels = { sv: "green", da: "green", exit: "yellow", seq: "green", prop: "red", pq: "none" } as const;

describe("Rosette", () => {
  const html = renderToStaticMarkup(<Rosette levels={levels} stage="1" size={160} />);
  it("draws six wedges, clockwise from the top, each with a title", () => {
    expect(html.match(/<path /g)).toHaveLength(6);
    for (const p of PETALS) expect(html).toContain(p.name);
  });
  it("uses a different colour token for each level", () => {
    expect(html).toContain("var(--petal-green)");
    expect(html).toContain("var(--petal-yellow)");
    expect(html).toContain("var(--petal-red)");
    expect(html).toContain("var(--petal-none)");
  });
  it("describes itself in words so colour is never the only signal", () => {
    expect(html).toContain('role="img"');
    expect(html).toMatch(/aria-label="Risk rosette: State validation green, Data availability green, Exit window yellow, Sequencer failure green, Proposer failure red, Post-quantum settlement not rated"/);
  });
  it("shows the stage digit at large sizes, R for under review, nothing when tiny", () => {
    expect(html).toContain(">1</text>");
    expect(renderToStaticMarkup(<Rosette levels={levels} stage="review" size={96} />)).toContain(">R</text>");
    expect(renderToStaticMarkup(<Rosette levels={levels} stage="1" size={24} />)).not.toContain("<text");
  });
  it("renders an unrated rollup without throwing", () => {
    expect(renderToStaticMarkup(<Rosette levels={{}} size={48} />)).toContain("not rated");
  });
});

describe("badges", () => {
  it("StageBadge words", () => {
    expect(renderToStaticMarkup(<StageBadge stage="2" />)).toContain("Stage 2");
    expect(renderToStaticMarkup(<StageBadge stage="review" />)).toContain("Under review");
  });
  it("GradePill always carries the letter and an accessible name", () => {
    const a = renderToStaticMarkup(<GradePill grade="B" />);
    expect(a).toContain(">B<");
    expect(a).toContain('aria-label="Grade B"');
    expect(renderToStaticMarkup(<GradePill grade={null} />)).toContain("No grade yet");
  });
});
