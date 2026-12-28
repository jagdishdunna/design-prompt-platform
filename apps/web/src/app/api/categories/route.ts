import { NextResponse } from "next/server";
import { getPublicCategoriesSummary } from "@dpp/db";

export async function GET() {
  return NextResponse.json({ categories: getPublicCategoriesSummary() });
}
