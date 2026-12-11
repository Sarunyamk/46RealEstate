import "server-only";
import type { CreateAttributeDefinitionData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { createAttributeDefinitionRecord } from "@/server/api/attribute-definitions";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_BODY_BYTES = 96 * 1024;
const statuses = new Set([201, 400, 401, 403, 409, 413, 415]);
export async function postAttributeDefinition(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, MAX_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await createAttributeDefinitionRecord(
      parsed.body as CreateAttributeDefinitionData["body"],
      token,
    );
    const status = result.response?.status;
    return privateResponse(status !== undefined && statuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
