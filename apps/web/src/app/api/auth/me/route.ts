import { NextResponse } from "next/server";
import { getCurrentPublicUser, SESSION_COOKIE_NAME } from "@/lib/session";

export async function GET() {
  const user = await getCurrentPublicUser();
  return NextResponse.json({ user });
}

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
