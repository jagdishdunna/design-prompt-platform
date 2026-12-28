import { NextResponse } from "next/server";
import { publishWebsiteToPublicCatalog } from "@dpp/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const result = publishWebsiteToPublicCatalog(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "PUBLISH_ERROR", message: err instanceof Error ? err.message : "Failed to publish" } },
      { status: 400 }
    );
  }
}
