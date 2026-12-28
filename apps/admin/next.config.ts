import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@dpp/ui",
    "@dpp/shared-types",
    "@dpp/schemas",
    "@dpp/configuration",
    "@dpp/db",
    "@dpp/browser-extractor",
    "@dpp/section-detector",
    "@dpp/ai-analysis",
    "@dpp/prompt-generator",
    "@dpp/pipeline",
  ],
  serverExternalPackages: ["playwright", "playwright-core", "sharp"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      const existing = Array.isArray(config.externals) ? config.externals : [config.externals].filter(Boolean);
      config.externals = [...existing, "playwright", "playwright-core", "sharp"];
    }
    return config;
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
