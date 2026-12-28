import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@dpp/ui",
    "@dpp/shared-types",
    "@dpp/schemas",
    "@dpp/configuration",
    "@dpp/db",
  ],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/preview-frame/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self';",
          },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
