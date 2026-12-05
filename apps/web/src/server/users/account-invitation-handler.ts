import "server-only";
import type { NextRequest } from "next/server";
import { revokeAccountInvitation, sendAccountInvitation } from "@/server/api/users";
import { isSameOrigin, privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

async function mutateAccountInvitation(
  request: NextRequest,
  send: (token: string) => Promise<{ response?: Response | undefined }>,
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);

  try {
    const result = await send(token);
    switch (result.response?.status) {
      case 204:
      case 400:
      case 401:
      case 403:
      case 409:
        return privateResponse(result.response.status);
      default:
        return privateResponse(503);
    }
  } catch {
    return privateResponse(503);
  }
}

export function postAccountInvitation(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  return mutateAccountInvitation(request, async (token) => {
    const { userId } = await params;
    return sendAccountInvitation(userId, token);
  });
}

export function deleteAccountInvitation(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string; invitationId: string }> },
) {
  return mutateAccountInvitation(request, async (token) => {
    const { userId, invitationId } = await params;
    return revokeAccountInvitation(userId, invitationId, token);
  });
}
