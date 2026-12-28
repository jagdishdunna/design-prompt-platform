import { NextResponse } from "next/server";
import { queryPublishedDesigns } from "@dpp/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const designs = queryPublishedDesigns({
    q: searchParams.get("q") ?? undefined,
    scope: searchParams.get("scope") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    style: searchParams.get("style") ?? undefined,
    industry: searchParams.get("industry") ?? undefined,
    color: searchParams.get("color") ?? undefined,
    theme: searchParams.get("theme") ?? undefined,
    animation: searchParams.get("animation") ?? undefined,
    tech: searchParams.get("tech") ?? undefined,
    complexity: searchParams.get("complexity") ?? undefined,
    tier: searchParams.get("tier") ?? undefined,
    verifiedTool: searchParams.get("verified_tool") ?? undefined,
    sort: (searchParams.get("sort") as never) ?? "featured",
    limit: searchParams.get("limit") ? Number(searchParams.get("limit")) : undefined,
  });
  return NextResponse.json({ designs, total: designs.length });
}
