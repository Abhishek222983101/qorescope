"use client";
/* eslint-disable react-hooks/set-state-in-effect -- reads viewport width and the resolved font once after mount */

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import HalftoneWordmarkFooter from "./halftone-wordmark-footer";
import { Mark } from "@/components/site/Mark";

/** Canvas can't resolve CSS variables, so read the real font family once mounted. */
export function LandingFooter() {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const [ff, setFf] = useState<string | null>(null);
  const [h, setH] = useState(640);
  useEffect(() => {
    // Height = link block + one wordmark line, so there is no dead band between them.
    const size = () => setH(window.innerWidth < 768 ? 660 : Math.round(262 + 0.22 * window.innerWidth));
    size();
    setFf(getComputedStyle(document.body).fontFamily);
    window.addEventListener("resize", size);
    return () => window.removeEventListener("resize", size);
  }, []);
  if (!ff) return <div style={{ height: h }} aria-hidden />;
  return (
    <div style={{ ["--foreground" as string]: dark ? "#ededef" : "#09090b" }}>
    <HalftoneWordmarkFooter
      key={dark ? "dark" : "light"}
      status={
        <span className="inline-flex items-center gap-2">
          <Mark className="size-4" />
          <span className="size-1.5 rounded-full bg-[#3fd08f]" />
          Method m1 · QoreChain testnet, indexed every 10 minutes
        </span>
      }
      wordmark="qorescope"
      fontFamily={ff}
      monoFamily={ff}
      height={`${h}px`}
      crop={0}
      palette={dark ? { background: "#0b0b0c", ink: "#ededef", warm: "#3fd08f" } : { background: "#f4f4f5", ink: "#18181b", warm: "#0f7b4b" }}
      label="Qorescope"
      meta="An independent, open-source risk monitor for QoreChain rollups. A published heuristic, not an audit; testnet data. UI shell adapted from our NiryatIQ prototype; components from 21st.dev and Magic UI (MIT)."
      columns={[
        { title: "Product", links: [{ label: "Rollup board", href: "/rollups" }, { label: "Verify a receipt", href: "/verify" }, { label: "Signed verdicts", href: "/verdicts" }, { label: "Watchers", href: "/watchers" }] },
        { title: "Trust", links: [{ label: "How we rate", href: "/method" }, { label: "Proof, checked live", href: "/proof" }, { label: "Limits", href: "https://github.com/Abhishek222983101/qorescope/blob/main/docs/LIMITS.md" }, { label: "Threat model", href: "https://github.com/Abhishek222983101/qorescope/blob/main/docs/THREAT_MODEL.md" }] },
        { title: "Build", links: [{ label: "API, badge and MCP", href: "/developers" }, { label: "Source code", href: "https://github.com/Abhishek222983101/qorescope" }, { label: "QoreChain docs", href: "https://docs.qorechain.io" }, { label: "Explorer", href: "https://dashboard.qorechain.io/explorer" }] },
      ]}
    />
    </div>
  );
}
