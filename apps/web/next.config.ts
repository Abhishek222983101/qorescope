import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  transpilePackages: ["@qorescope/core", "@qorescope/db"],
  serverExternalPackages: ["@qorechain/rdk", "@qorechain/pqc", "@qorechain/sdk", "@qorechain/qoresign"],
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
