import "server-only";
import type { NextRequest } from "next/server";
import { patchAccountRole, patchAccountStatus, putAccountSchemaGrant } from "@/server/api/users";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_ACCOUNT_PATCH_BODY_BYTES = 256;
const accountPatchResponses = new Set([204, 400, 401, 403, 404, 409, 415]);

function accountPatchHandler<Body extends object>(
  send: (userId: string, body: Body, token: string) => Promise<{ response?: Response | undefined }>,
) {
  return async (request: NextRequest, { params }: { params: Promise<{ userId: string }> }) => {
    if (!isSameOrigin(request)) return privateResponse(403);
    const token = requestSessionToken(request);
    if (!token) return privateResponse(401);
    const parsed = await readJsonMutation(request, MAX_ACCOUNT_PATCH_BODY_BYTES);
    if (!parsed.ok) return privateResponse(parsed.status);

    try {
      const { userId } = await params;
      const result = await send(userId, parsed.body as Body, token);
      const status = result.response?.status;
      return privateResponse(
        status !== undefined && accountPatchResponses.has(status) ? status : 503,
      );
    } catch {
      return privateResponse(503);
    }
  };
}

export const patchUserStatus = accountPatchHandler(patchAccountStatus);
export const patchUserRole = accountPatchHandler(patchAccountRole);
export const putUserSchemaGrant = accountPatchHandler(putAccountSchemaGrant);
