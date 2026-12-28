import { NextResponse } from "next/server";
import { toggleSaveDesign } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in to save designs." } }, { status: 401 });
  }
  const { id } = await params;
  try {
    const result = toggleSaveDesign(user.id, id, true, user.plan_tier);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: { code: "PLAN_LIMIT", message: err instanceof Error ? err.message : "Save limit reached" } },
      { status: 403 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  const { id } = await params;
  const result = toggleSaveDesign(user.id, id, false, user.plan_tier);
  return NextResponse.json(result);
}
