import { NextResponse } from "next/server";
import { listSources, upsertSource } from "@dpp/db";

export async function GET() {
  return NextResponse.json({ sources: listSources() });
}

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name?: string;
    baseUrl?: string;
    sourceType?: string;
    isAllowlisted?: boolean;
    dailyLimit?: number;
  };
  if (!body.name || !body.baseUrl) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "name and baseUrl are required" } },
      { status: 400 }
    );
  }
  const id = upsertSource({
    name: body.name,
    baseUrl: body.baseUrl,
    sourceType: body.sourceType ?? "manual",
    isAllowlisted: body.isAllowlisted ?? true,
    dailyLimit: body.dailyLimit ?? 10,
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
