import { NextResponse } from "next/server";
import { queryPublishedDesigns } from "@dpp/db";

export async function GET() {
  const designs = queryPublishedDesigns({ sort: "featured", limit: 6 }).filter((d) => d.is_featured);
  return NextResponse.json({ designs });
}
