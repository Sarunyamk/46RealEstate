import "server-only";
import type { AcceptInvitationData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { submitInvitationAcceptance } from "@/server/api/users";
import { MAX_AUTH_JSON_BODY_BYTES } from "./auth.constants";
import { isSameOrigin, privateResponse, readJsonMutation } from "./bff";

export async function postInvitationAcceptance(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const parsed = await readJsonMutation(request, MAX_AUTH_JSON_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);

  try {
    const result = await submitInvitationAcceptance(parsed.body as AcceptInvitationData["body"]);
    switch (result.response?.status) {
      case 204:
      case 400:
      case 401:
      case 429:
        return privateResponse(result.response.status);
      default:
        return privateResponse(503);
    }
  } catch {
    return privateResponse(503);
  }
}
