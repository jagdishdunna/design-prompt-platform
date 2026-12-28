import { NextResponse } from "next/server";
import { authenticateOrDemoLogin } from "@dpp/db";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; password?: string };
  const auth = authenticateOrDemoLogin(body.email ?? "", body.password);
  if (!auth) {
    return NextResponse.json(
      { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password." } },
      { status: 401 }
    );
  }
  const res = NextResponse.json({ user: auth.user });
  res.cookies.set(SESSION_COOKIE_NAME, auth.token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 3600,
  });
  return res;
}
