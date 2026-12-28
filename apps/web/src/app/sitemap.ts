import type { MetadataRoute } from "next";
import { getPublicCategoriesSummary, queryPublishedDesigns } from "@dpp/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticRoutes = [
    "",
    "/explore",
    "/websites",
    "/sections",
    "/animations",
    "/components",
    "/backgrounds",
    "/typography",
    "/styles",
    "/industries",
    "/collections",
    "/pricing",
    "/about",
    "/licensing",
    "/privacy",
    "/terms",
  ].map((p) => ({
    url: `${baseUrl}${p}`,
    lastModified: new Date(),
  }));

  const categories = getPublicCategoriesSummary().map((c) => ({
    url: `${baseUrl}/category/${c.slug}`,
    lastModified: new Date(),
  }));

  const designs = queryPublishedDesigns({}).map((d) => ({
    url: `${baseUrl}/design/${d.slug}`,
    lastModified: new Date(d.published_at),
  }));

  return [...staticRoutes, ...categories, ...designs];
}
