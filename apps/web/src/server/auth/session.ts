import "server-only";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { fetchSession } from "@/server/api/auth";
import { SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "./auth.constants";

export function requestSessionToken(request: NextRequest) {
  return request.cookies.get(SESSION_COOKIE)?.value;
}

export function setSessionCookie(response: NextResponse, token: string, expires: Date) {
  response.cookies.set(SESSION_COOKIE, token, { ...SESSION_COOKIE_OPTIONS, expires });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...SESSION_COOKIE_OPTIONS, maxAge: 0 });
}

export async function readBackOfficeSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function readBackOfficeSession() {
  const token = await readBackOfficeSessionToken();
  if (!token) return "signed-out";
  try {
    const result = await fetchSession(token);
    if (result.response?.ok && result.data) return "signed-in";
    return result.response?.status === 401 ? "signed-out" : "unavailable";
  } catch {
    return "unavailable";
  }
}
