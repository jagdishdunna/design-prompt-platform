import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@dpp/shared-types": path.resolve(__dirname, "packages/shared-types/src/index.ts"),
      "@dpp/schemas": path.resolve(__dirname, "packages/schemas/src/index.ts"),
      "@dpp/configuration": path.resolve(__dirname, "packages/configuration/src/index.ts"),
      "@dpp/db": path.resolve(__dirname, "packages/db/src/index.ts"),
      "@dpp/ui": path.resolve(__dirname, "packages/ui/src/index.ts"),
      "@dpp/browser-extractor": path.resolve(__dirname, "services/browser-extractor/src/index.ts"),
      "@dpp/section-detector": path.resolve(__dirname, "services/section-detector/src/index.ts"),
      "@dpp/ai-analysis": path.resolve(__dirname, "services/ai-analysis/src/index.ts"),
      "@dpp/prompt-generator": path.resolve(__dirname, "services/prompt-generator/src/index.ts"),
      "@dpp/pipeline": path.resolve(__dirname, "services/pipeline/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    testTimeout: 45_000,
  },
});
