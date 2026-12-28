import { NextResponse } from "next/server";
import { deleteUserCollection, updateUserCollection } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  const { id } = await params;
  const body = (await req.json()) as { name?: string; addDesignId?: string; removeDesignId?: string };
  try {
    updateUserCollection(user.id, id, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: err instanceof Error ? err.message : "Update failed" } },
      { status: 400 }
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
  deleteUserCollection(user.id, id);
  return NextResponse.json({ ok: true });
}
