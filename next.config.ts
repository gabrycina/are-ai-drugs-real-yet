import type { NextConfig } from "next";
import companies from "./data/companies.json";

const ids = companies.map((c) => c.id).join("|");

const nextConfig: NextConfig = {
  // Short share links (/?company=insilico) land on the prebuilt company page.
  redirects: async () => [
    { source: "/", has: [{ type: "query", key: "company", value: `(?<id>${ids})` }], destination: "/company/:id", permanent: false },
  ],
  // Font file names contain a content hash, so browsers can keep them for good.
  headers: async () => [
    { source: "/fonts/:file", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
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
