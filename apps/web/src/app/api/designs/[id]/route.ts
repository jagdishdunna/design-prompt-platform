import { NextResponse } from "next/server";
import {
  getPublishedDesignById,
  getPublishedDesignBySlug,
  getRelatedDesigns,
} from "@dpp/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const design = getPublishedDesignBySlug(id) ?? getPublishedDesignById(id);
  if (!design) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });
  }
  const related = getRelatedDesigns(design, 4);
  return NextResponse.json({ design, related });
}
