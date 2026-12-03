import "server-only";
import type { LoginData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { signIn, signOut } from "@/server/api/auth";
import { authResponse, isSameOrigin, readSignInBody } from "./bff";
import { clearSessionCookie, requestSessionToken, setSessionCookie } from "./session";

export async function postLogin(request: NextRequest) {
  if (!isSameOrigin(request)) return authResponse(403);
  if (
    request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !==
    "application/json"
  ) {
    return authResponse(415);
  }

  let body: unknown;
  try {
    body = await readSignInBody(request);
  } catch (error) {
    return authResponse(error instanceof RangeError ? 413 : 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return authResponse(400);

  try {
    // Nest validates the request against the schema that generates LoginData.
    const result = await signIn(body as LoginData["body"], requestSessionToken(request));
    if (result.response?.ok && result.data) {
      const response = authResponse(204);
      setSessionCookie(response, result.data.token, new Date(result.data.expiresAt));
      return response;
    }
    const status = result.response?.status;
    return authResponse(status === 400 || status === 401 || status === 429 ? status : 503);
  } catch {
    return authResponse(503);
  }
}

export async function postLogout(request: NextRequest) {
  if (!isSameOrigin(request)) return authResponse(403);
  const token = requestSessionToken(request);
  if (token) {
    try {
      const result = await signOut(token);
      if (result.response?.status !== 204 && result.response?.status !== 401) {
        return authResponse(503);
      }
    } catch {
      return authResponse(503);
    }
  }
  const response = authResponse(204);
  clearSessionCookie(response);
  return response;
}
