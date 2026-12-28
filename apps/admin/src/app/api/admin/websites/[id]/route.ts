import { NextResponse } from "next/server";
import { getWebsiteInspectorData } from "@dpp/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = getWebsiteInspectorData(id);
  if (!data) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Website not found" } },
      { status: 404 }
    );
  }
  return NextResponse.json(data);
}
