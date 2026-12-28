import { NextResponse } from "next/server";
import { queryPublishedDesigns } from "@dpp/db";

export async function GET() {
  const designs = queryPublishedDesigns({ sort: "popular", limit: 8 });
  return NextResponse.json({ designs });
}
