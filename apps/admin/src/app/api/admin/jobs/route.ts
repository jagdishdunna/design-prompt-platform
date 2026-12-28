import { NextResponse } from "next/server";
import { listJobs } from "@dpp/db";

export async function GET() {
  return NextResponse.json({ jobs: listJobs(100) });
}
