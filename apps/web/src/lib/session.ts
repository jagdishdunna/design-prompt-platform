import { cookies } from "next/headers";
import { getUserBySessionToken } from "@dpp/db";

export const SESSION_COOKIE_NAME = "dpp_session";

export async function getCurrentPublicUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getUserBySessionToken(token);
}
