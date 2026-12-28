import { NextResponse } from "next/server";
import { createProcessingJob, getWebsiteInspectorData } from "@dpp/db";
import { executeExtractionJob } from "@dpp/pipeline";
import { ExtractionOptionsSchema } from "@dpp/schemas";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const inspector = getWebsiteInspectorData(id);
  if (!inspector) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Website not found" } },
      { status: 404 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const options = ExtractionOptionsSchema.parse(body.options ?? {});
  const job = createProcessingJob({
    websiteId: id,
    jobType: "extract",
    priority: typeof body.priority === "number" ? body.priority : 5,
    options,
  }) as { id: string };

  const result = await executeExtractionJob({ jobId: job.id });
  return NextResponse.json({ jobId: job.id, execution: result });
}
