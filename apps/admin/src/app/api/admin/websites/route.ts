import { NextResponse } from "next/server";
import { SSRFError } from "@dpp/browser-extractor";
import { listWebsites } from "@dpp/db";
import { executeExtractionJob, submitWebsiteForExtraction } from "@dpp/pipeline";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const websites = listWebsites(status);
  return NextResponse.json({ websites });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const runSync = body.runSync !== false;
    const allowLoopback =
      process.env.ALLOW_LOCALHOST_FOR_TESTS === "true" && Boolean(body.allowLoopbackForLocalTests);

    const submitted = await submitWebsiteForExtraction({
      url: String(body.url ?? ""),
      sourceId: typeof body.sourceId === "string" ? body.sourceId : undefined,
      sourceName: typeof body.sourceName === "string" ? body.sourceName : undefined,
      attribution: typeof body.attribution === "string" ? body.attribution : undefined,
      permissionStatus: body.permissionStatus as never,
      category: typeof body.category === "string" ? body.category : undefined,
      industry: typeof body.industry === "string" ? body.industry : undefined,
      priority: typeof body.priority === "number" ? body.priority : undefined,
      options: typeof body.options === "object" && body.options ? (body.options as never) : undefined,
      allowLoopbackForLocalTests: allowLoopback,
    });

    if (runSync) {
      const result = await executeExtractionJob({
        jobId: submitted.jobId,
        allowLoopbackForLocalTests: allowLoopback,
      });
      return NextResponse.json({ ...submitted, execution: result }, { status: 201 });
    }

    return NextResponse.json(submitted, { status: 202 });
  } catch (err) {
    if (err instanceof SSRFError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: 422 }
      );
    }
    const message = err instanceof Error ? err.message : "Failed to submit website.";
    return NextResponse.json({ error: { code: "EXTRACTION_ERROR", message } }, { status: 400 });
  }
}
