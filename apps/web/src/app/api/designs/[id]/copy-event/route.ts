import { NextResponse } from "next/server";
import { recordPromptCopyEvent } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { promptType?: string; toolTarget?: string };
  const user = await getCurrentPublicUser();
  recordPromptCopyEvent(id, body.promptType ?? "QUICK", body.toolTarget ?? "universal", user?.id);
  return NextResponse.json({ ok: true });
}
