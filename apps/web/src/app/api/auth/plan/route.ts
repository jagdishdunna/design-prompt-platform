import { NextResponse } from "next/server";
import { updateUserPlanTier } from "@dpp/db";
import { getCurrentPublicUser } from "@/lib/session";

export async function POST(req: Request) {
  const user = await getCurrentPublicUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Sign in required." } }, { status: 401 });
  }
  const body = (await req.json()) as { planTier?: string };
  const tier = body.planTier === "PRO" ? "PRO" : "FREE";
  updateUserPlanTier(user.id, tier);
  return NextResponse.json({ ok: true, planTier: tier });
}
