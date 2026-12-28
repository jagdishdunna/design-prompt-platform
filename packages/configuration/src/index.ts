import path from "node:path";
import type { ViewportConfig } from "@dpp/shared-types";

export const DEFAULT_VIEWPORTS: ViewportConfig[] = [
  { name: "desktop", label: "Desktop", width: 1440, height: 900, deviceScaleFactor: 1 },
  { name: "laptop", label: "Laptop", width: 1280, height: 800, deviceScaleFactor: 1 },
  { name: "tablet", label: "Tablet", width: 768, height: 1024, deviceScaleFactor: 2 },
  { name: "mobile", label: "Mobile", width: 390, height: 844, deviceScaleFactor: 2 },
];

export const INITIAL_INSPIRATION_SOURCES = [
  { name: "Manual Submission", baseUrl: "https://manual.internal", sourceType: "manual", isAllowlisted: true, dailyLimit: 50 },
  { name: "Awwwards", baseUrl: "https://www.awwwards.com", sourceType: "crawl", isAllowlisted: true, dailyLimit: 10 },
  { name: "Godly", baseUrl: "https://godly.website", sourceType: "crawl", isAllowlisted: true, dailyLimit: 10 },
  { name: "Land-book", baseUrl: "https://land-book.com", sourceType: "crawl", isAllowlisted: true, dailyLimit: 15 },
  { name: "SiteInspire", baseUrl: "https://www.siteinspire.com", sourceType: "crawl", isAllowlisted: true, dailyLimit: 10 },
  { name: "Codrops", baseUrl: "https://tympanus.net/codrops", sourceType: "rss", isAllowlisted: true, dailyLimit: 10 },
  { name: "Lapa Ninja", baseUrl: "https://www.lapa.ninja", sourceType: "crawl", isAllowlisted: true, dailyLimit: 10 },
  { name: "One Page Love", baseUrl: "https://onepagelove.com", sourceType: "rss", isAllowlisted: true, dailyLimit: 10 },
  { name: "Community Submissions", baseUrl: "https://community.internal", sourceType: "community", isAllowlisted: true, dailyLimit: 25 },
] as const;

export const QUALITY_WEIGHTS_DEFAULT = {
  visual_quality: 20,
  prompt_reproducibility: 20,
  originality: 15,
  responsive_behavior: 15,
  functionality: 10,
  animation_quality: 10,
  accessibility: 5,
  performance: 5,
  publication_threshold: 85,
} as const;

export function getWorkspaceRoot(): string {
  // Resolve monorepo root reliably whether invoked from root or apps/admin
  const cwd = process.cwd();
  if (cwd.endsWith(`${path.sep}apps${path.sep}admin`) || cwd.endsWith(`${path.sep}apps${path.sep}web`)) {
    return path.resolve(cwd, "..", "..");
  }
  return cwd;
}

export function getStorageRoot(): string {
  const root = getWorkspaceRoot();
  const configured = process.env.DPP_STORAGE_ROOT;
  if (!configured) return path.join(root, "storage");
  return path.isAbsolute(configured) ? configured : path.resolve(root, configured);
}

export function getDatabasePath(): string {
  const root = getWorkspaceRoot();
  const configured = process.env.DPP_DB_PATH;
  if (!configured) return path.join(root, "storage", "dpp_phase1.db");
  return path.isAbsolute(configured) ? configured : path.resolve(root, configured);
}
