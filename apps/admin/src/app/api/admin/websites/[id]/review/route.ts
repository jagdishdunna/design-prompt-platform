import { NextResponse } from "next/server";
import { updateWebsiteStatus, writeAuditLog } from "@dpp/db";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = (await req.json()) as { decision?: string; notes?: string };
  const decision = body.decision === "APPROVE" ? "APPROVED" : body.decision === "REJECT" ? "REJECTED" : null;
  if (!decision) {
    return NextResponse.json(
      { error: { code: "INVALID_DECISION", message: "Decision must be APPROVE or REJECT." } },
      { status: 400 }
    );
  }
  updateWebsiteStatus(id, decision);
  writeAuditLog("admin-reviewer", `REVIEW_${decision}`, "website", id, {
    notes: body.notes ?? "",
  });
  return NextResponse.json({ ok: true, status: decision });
}
