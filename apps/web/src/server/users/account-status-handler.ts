import "server-only";
import type { ChangeAccountStatusData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { patchAccountStatus } from "@/server/api/users";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_ACCOUNT_STATUS_BODY_BYTES = 256;
const accountStatusResponses = new Set([204, 400, 401, 403, 404, 409, 415]);

export async function patchUserStatus(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, MAX_ACCOUNT_STATUS_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);

  try {
    const { userId } = await params;
    const result = await patchAccountStatus(
      userId,
      parsed.body as ChangeAccountStatusData["body"],
      token,
    );
    const status = result.response?.status;
    return privateResponse(
      status !== undefined && accountStatusResponses.has(status) ? status : 503,
    );
  } catch {
    return privateResponse(503);
  }
}
