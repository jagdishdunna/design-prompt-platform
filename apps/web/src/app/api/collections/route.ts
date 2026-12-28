import { NextResponse } from "next/server";
import { createUserCollection, listUserCollections } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  return NextResponse.json({ collections: listUserCollections(user.id) });
}

export async function POST(req: Request) {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  const body = (await req.json()) as { name?: string; description?: string };
  if (!body.name?.trim()) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Collection name is required." } }, { status: 400 });
  }
  try {
    const id = createUserCollection(user.id, body.name, body.description ?? "", user.plan_tier);
    return NextResponse.json({ id, ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: { code: "PLAN_LIMIT", message: err instanceof Error ? err.message : "Limit reached" } },
      { status: 403 }
    );
  }
}
