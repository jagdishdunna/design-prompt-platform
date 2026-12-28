import { NextResponse } from "next/server";
import { createCommunitySubmission } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as { url?: string; title?: string; category?: string; notes?: string };
  if (!body.url?.trim() || !body.title?.trim()) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "URL and title are required." } },
      { status: 400 }
    );
  }
  try {
    const parsed = new URL(body.url.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Only http/https URLs allowed");
    }
  } catch {
    return NextResponse.json({ error: { code: "INVALID_URL", message: "Enter a valid http/https URL." } }, { status: 400 });
  }
  const user = await getCurrentPublicUser();
  const id = createCommunitySubmission({
    url: body.url,
    title: body.title,
    category: body.category ?? "landing-page",
    notes: body.notes ?? "",
    userId: user?.id,
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
