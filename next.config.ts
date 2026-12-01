import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  webpack(config, { dev }) {
    // Keep the supported Webpack fallback on the same Tailwind compilation path.
    config.module.rules.unshift({
      test: /[\\/]app[\\/]globals\.css$/,
      enforce: "pre",
      use: [{ loader: require.resolve("@tailwindcss/turbopack"), options: { optimize: !dev } }],
    });
    return config;
  },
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
