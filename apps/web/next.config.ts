import type { NextConfig } from "next";

/**
 * Security headers. The page runs Next's inline bootstrap scripts, so script-src needs 'unsafe-inline' (a nonce would make
 * every page dynamic); everything else is locked down: no framing, no plugins, same-origin forms, and the browser may only
 * talk to this site and the QoreChain REST endpoint the verdict form reads a key status from.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://api-testnet.qore.host",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  async headers() {
    // The badge is meant to be embedded by other sites, so it must not be blocked from cross-origin use.
    return [
      { source: "/((?!api/badge).*)", headers: securityHeaders },
      { source: "/api/badge/:id", headers: securityHeaders.filter((h) => h.key !== "Cross-Origin-Opener-Policy" && h.key !== "X-Frame-Options") },
    ];
  },
  transpilePackages: ["@qorescope/core", "@qorescope/db"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
