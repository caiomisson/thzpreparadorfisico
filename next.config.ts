import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // App 100% autenticado e dinâmico: renderização por requisição
  cacheComponents: false,
  partialPrefetching: false,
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
