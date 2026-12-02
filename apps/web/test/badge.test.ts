import { describe, expect, it } from "vitest";
import { badgeSvg, COLOR } from "../src/lib/badge";

describe("badge", () => {
  it("is a 20 px tall, two-part SVG with an accessible name", () => {
    const svg = badgeSvg("Qorescope", "Stage 1 · A", COLOR["1"]!);
    expect(svg).toMatch(/height="20"/);
    expect(svg).toMatch(/aria-label="Qorescope: Stage 1 · A"/);
    expect(svg.match(/<rect /g)).toHaveLength(3);
  });
  it("width follows the text, so longer values are wider", () => {
    const w = (v: string) => Number(/width="(\d+)"/.exec(badgeSvg("Qorescope", v, "#000"))![1]);
    expect(w("not tracked")).toBeGreaterThan(w("busy"));
  });
  it("escapes anything that could break out of the SVG", () => {
    const svg = badgeSvg("a", `"><script>alert(1)</script>`, "#000");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
  });
  it("has a colour for every stage", () => {
    for (const k of ["2", "1", "0", "review"]) expect(COLOR[k]).toMatch(/^#[0-9a-f]{6}$/);
  });
});
