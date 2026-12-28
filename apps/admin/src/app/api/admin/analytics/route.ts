import { NextResponse } from "next/server";
import { getDashboardStats } from "@dpp/db";

export async function GET() {
  return NextResponse.json({ stats: getDashboardStats() });
}
