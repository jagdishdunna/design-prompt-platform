import { NextResponse } from "next/server";
import { registerPublicUser } from "@dpp/db";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; displayName?: string; password?: string };
  if (!body.email?.trim() || !body.displayName?.trim() || (body.password ?? "").length < 6) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Valid email, display name, and >=6 char password required." } },
      { status: 400 }
    );
  }
  try {
    const auth = registerPublicUser(body.email, body.displayName, body.password!);
    const res = NextResponse.json({ user: auth.user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, auth.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 3600,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: { code: "REGISTER_ERROR", message: err instanceof Error ? err.message : "Failed to register" } },
      { status: 409 }
    );
  }
}
