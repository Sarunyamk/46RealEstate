import "server-only";
import type { NextRequest } from "next/server";
import { sendAccountInvitation } from "@/server/api/users";
import { isSameOrigin, privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

export async function postAccountInvitation(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);

  try {
    const { userId } = await params;
    const result = await sendAccountInvitation(userId, token);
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
