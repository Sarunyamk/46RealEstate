import "server-only";
import type {
  CreateAttributeDefinitionData,
  UpdateAttributeDefinitionData,
  DeprecateAttributeDefinitionData,
} from "@46/api-client";
import type { NextRequest } from "next/server";
import {
  createAttributeDefinitionRecord,
  updateAttributeDefinitionRecord,
  deprecateAttributeDefinitionRecord,
} from "@/server/api/attribute-definitions";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_BODY_BYTES = 96 * 1024;
const statuses = new Set([200, 201, 204, 400, 401, 403, 404, 409, 413, 415]);
async function attributeDefinitionMutation(
  request: NextRequest,
  send: (body: object, token: string) => Promise<{ response?: Response | undefined }>,
  maxBytes = MAX_BODY_BYTES,
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, maxBytes);
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await send(parsed.body, token);
    const status = result.response?.status;
    return privateResponse(status !== undefined && statuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}

export function postAttributeDefinition(request: NextRequest) {
  return attributeDefinitionMutation(request, (body, token) =>
    createAttributeDefinitionRecord(body as CreateAttributeDefinitionData["body"], token),
  );
}
export async function putAttributeDefinition(
  request: NextRequest,
  { params }: { params: Promise<{ definitionId: string }> },
) {
  const { definitionId } = await params;
  return attributeDefinitionMutation(request, (body, token) =>
    updateAttributeDefinitionRecord(
      definitionId,
      body as UpdateAttributeDefinitionData["body"],
      token,
    ),
  );
}

export async function postAttributeDefinitionDeprecation(
  request: NextRequest,
  { params }: { params: Promise<{ definitionId: string }> },
) {
  const { definitionId } = await params;
  return attributeDefinitionMutation(
    request,
    (body, token) =>
      deprecateAttributeDefinitionRecord(
        definitionId,
        body as DeprecateAttributeDefinitionData["body"],
        token,
      ),
    4096,
  );
}
