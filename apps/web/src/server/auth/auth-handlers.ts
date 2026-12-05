import "server-only";
import type { LoginData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { signIn, signOut } from "@/server/api/auth";
import { MAX_AUTH_JSON_BODY_BYTES } from "./auth.constants";
import { isSameOrigin, privateResponse, readJsonMutation } from "./bff";
import { clearSessionCookie, requestSessionToken, setSessionCookie } from "./session";

export async function postLogin(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const parsed = await readJsonMutation(request, MAX_AUTH_JSON_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);

  try {
    // Nest validates the request against the schema that generates LoginData.
    const result = await signIn(parsed.body as LoginData["body"], requestSessionToken(request));
    if (result.response?.ok && result.data) {
      const response = privateResponse(204);
      setSessionCookie(response, result.data.token, new Date(result.data.expiresAt));
      return response;
    }
    const status = result.response?.status;
    return privateResponse(status === 400 || status === 401 || status === 429 ? status : 503);
  } catch {
    return privateResponse(503);
  }
}

export async function postLogout(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (token) {
    try {
      const result = await signOut(token);
      if (result.response?.status !== 204 && result.response?.status !== 401) {
        return privateResponse(503);
      }
    } catch {
      return privateResponse(503);
    }
  }
  const response = privateResponse(204);
  clearSessionCookie(response);
  return response;
}
