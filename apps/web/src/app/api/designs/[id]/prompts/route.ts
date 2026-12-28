import { NextResponse } from "next/server";
import { getGatedDesignPrompts, getPublishedDesignById, getPublishedDesignBySlug } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const design = getPublishedDesignById(id) ?? getPublishedDesignBySlug(id);
  if (!design) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Design not found" } }, { status: 404 });
  }

  const user = await getCurrentPublicUser();
  const planTier = user?.plan_tier ?? "FREE";
  const prompts = getGatedDesignPrompts(design.id, planTier);

  return NextResponse.json({
    designId: design.id,
    userPlanTier: planTier,
    prompts,
  });
}
