import { NextResponse } from "next/server";
import { SSRFError } from "@dpp/browser-extractor";
import { appendJobLog, getJobDetail, updateJobStage } from "@dpp/db";
import { executeExtractionJob } from "@dpp/pipeline";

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
  updateJobStage(id, "QUEUED", "QUEUED", []);
  appendJobLog(id, "QUEUED", "info", "Manual job retry initiated by administrator");
  try {
    const execution = await executeExtractionJob({ jobId: id });
    return NextResponse.json({ ok: true, execution });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Retry failed";
    const status = err instanceof SSRFError ? 422 : 500;
    return NextResponse.json(
      { error: { code: err instanceof SSRFError ? err.code : "RETRY_FAILED", message } },
      { status }
    );
  }
}
