import "server-only";
import type { NextRequest } from "next/server";
import {
  completeAccountPasswordReset,
  requestAccountPasswordReset,
  submitInvitationAcceptance,
} from "@/server/api/users";
import { MAX_AUTH_JSON_BODY_BYTES } from "./auth.constants";
import { isSameOrigin, privateResponse, readJsonMutation } from "./bff";
import { clearSessionCookie } from "./session";

async function postAccountLink<T>(
  request: NextRequest,
  send: (body: T) => Promise<{ response?: Response | undefined }>,
  successStatus: 202 | 204,
  clearSession = false,
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const parsed = await readJsonMutation(request, MAX_AUTH_JSON_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);

  try {
    const result = await send(parsed.body as T);
    const status = result.response?.status;
    if (status === successStatus) {
      const response = privateResponse(status);
      if (clearSession) clearSessionCookie(response);
      return response;
    }
    return privateResponse(status === 400 || status === 401 || status === 429 ? status : 503);
  } catch {
    return privateResponse(503);
  }
}

export function postInvitationAcceptance(request: NextRequest) {
  return postAccountLink(request, submitInvitationAcceptance, 204);
}

export function postPasswordResetRequest(request: NextRequest) {
  return postAccountLink(request, requestAccountPasswordReset, 202);
}

export function postPasswordResetCompletion(request: NextRequest) {
  return postAccountLink(request, completeAccountPasswordReset, 204, true);
}
