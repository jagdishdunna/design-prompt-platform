import { NextResponse } from "next/server";
import { createUserFeedback } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as { designId?: string; rating?: number; message?: string };
  if (!body.message?.trim()) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Message is required." } }, { status: 400 });
  }
  const user = await getCurrentPublicUser();
  const id = createUserFeedback({
    designId: body.designId,
    rating: body.rating,
    message: body.message,
    userId: user?.id,
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
