const FONT = "IBM Plex Mono, ui-monospace, SFMono-Regular, Menlo, monospace";
export const COLOR: Record<string, string> = { "2": "#1d7a4a", "1": "#3f8a3a", "0": "#a9710f", review: "#5d6573" };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A two-part, 20 px badge in shields style. Monospace, so width is exact: 6.6 px per character at 11 px. */
export function badgeSvg(label: string, value: string, color: string): string {
  const cw = 6.6;
  const lw = Math.round(label.length * cw + 16);
  const vw = Math.round(value.length * cw + 16);
  const w = lw + vw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${esc(label)}: ${esc(value)}"><title>${esc(label)}: ${esc(value)}</title><clipPath id="r"><rect width="${w}" height="20" rx="3"/></clipPath><g clip-path="url(#r)"><rect width="${lw}" height="20" fill="#1c2024"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/></g><g fill="#fff" font-family="${FONT}" font-size="11" text-anchor="middle"><text x="${lw / 2}" y="14">${esc(label)}</text><text x="${lw + vw / 2}" y="14" font-weight="600">${esc(value)}</text></g></svg>`;
}

