import type { NextConfig } from "next";

const staticExport = process.env.IUSEDAILY_STATIC_EXPORT === "true";
const tailwindStylesheets = /(?:^|[\\/])(?:globals|tool-utilities|organizer-utilities)\.css$/;

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  ...(staticExport
    ? { output: "export", images: { unoptimized: true } }
    : { cacheComponents: true, partialPrefetching: true }),
  webpack(config, { dev }) {
    // Keep the supported Webpack fallback on the same Tailwind compilation path.
    config.module.rules.unshift({
      test: tailwindStylesheets,
      enforce: "pre",
      use: [{ loader: require.resolve("@tailwindcss/turbopack"), options: { optimize: !dev } }],
    });
    return config;
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: { path: tailwindStylesheets },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
