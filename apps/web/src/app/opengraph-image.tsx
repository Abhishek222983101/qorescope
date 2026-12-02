import { ImageResponse } from "next/og";

export const alt = "Qorescope: the independent risk monitor for QoreChain rollups";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Static share image: no live data, so it never shows a stale number. */
export default function Image() {
  const petals = ["#1d7a4a", "#1d7a4a", "#a9710f", "#1d7a4a", "#1d7a4a", "#1d7a4a"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fafafa", color: "#101214", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 30, letterSpacing: -0.5, fontWeight: 700 }}>Qorescope</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 76, lineHeight: 1.05, letterSpacing: -2, fontWeight: 700 }}>On paper the rollups are identical.</div>
            <div style={{ display: "flex", fontSize: 76, lineHeight: 1.05, letterSpacing: -2, fontWeight: 700, color: "#5d6573", marginTop: 8 }}>On chain they are not.</div>
            <div style={{ display: "flex", fontSize: 28, color: "#3a4048", marginTop: 32 }}>Independent ratings, receipts you can break, verdicts signed with ML-DSA-87.</div>
          </div>
          <div style={{ display: "flex", fontSize: 24, color: "#5d6573" }}>Quantum Pass · QoreChain Developer Fest · qorescope.vercel.app</div>
        </div>
        <div style={{ display: "flex", width: 360, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", width: 300, height: 300, borderRadius: 150, overflow: "hidden", background: "#fafafa", border: "6px solid #101214" }}>
            {petals.map((c, i) => (
              <div key={i} style={{ display: "flex", width: 100, height: 150, background: c, borderRight: "4px solid #fafafa", borderBottom: "4px solid #fafafa" }} />
            ))}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
