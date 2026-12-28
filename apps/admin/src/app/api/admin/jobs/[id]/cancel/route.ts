import { NextResponse } from "next/server";
import { appendJobLog, getJobDetail, updateJobStage } from "@dpp/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const detail = getJobDetail(id);
  if (!detail) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Job not found" } },
      { status: 404 }
    );
  }
  updateJobStage(id, "FAILED", "CANCELLED", [], "Cancelled by administrator");
  appendJobLog(id, "CANCELLED", "warn", "Job cancelled by administrator");
  return NextResponse.json({ ok: true });
}
