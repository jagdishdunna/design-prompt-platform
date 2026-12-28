import { NextResponse } from "next/server";
import { queryPublishedDesigns } from "@dpp/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";
  const results = queryPublishedDesigns({ q, limit: 24 });
  return NextResponse.json({ query: q, designs: results });
}
