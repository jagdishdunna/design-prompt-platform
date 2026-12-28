import { NextResponse } from "next/server";
import { getPublishedDesignById, getPublishedDesignBySlug } from "@dpp/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const design = getPublishedDesignById(id) ?? getPublishedDesignBySlug(id);
  if (!design) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });
  }
  return NextResponse.json({
    designId: design.id,
    slug: design.slug,
    previewUrl: `/preview-frame/${design.slug}`,
    sandbox: "allow-scripts",
    viewports: [
      { name: "desktop", width: 1440, height: 900 },
      { name: "tablet", width: 768, height: 1024 },
      { name: "mobile", width: 390, height: 844 },
    ],
  });
}
