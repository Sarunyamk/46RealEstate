import "server-only";
import type { CreatePropertyTypeData, UpdatePropertyTypeData } from "@46/api-client";
import type { NextRequest } from "next/server";
import {
  archivePropertyTypeRecord,
  createPropertyTypeRecord,
  updatePropertyTypeRecord,
} from "@/server/api/property-types";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_BODY_BYTES = 4096;
const allowedStatuses = new Set([201, 204, 400, 401, 403, 404, 409, 415]);

async function propertyTypeMutation(
  request: NextRequest,
  send: (body: object, token: string) => Promise<{ response?: Response | undefined }>,
  bodyMode: "json" | "none" = "json",
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed =
    bodyMode === "json"
      ? await readJsonMutation(request, MAX_BODY_BYTES)
      : { ok: true as const, body: {} };
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await send(parsed.body, token);
    const status = result.response?.status;
    return privateResponse(status !== undefined && allowedStatuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}

export function postPropertyType(request: NextRequest) {
  return propertyTypeMutation(request, (body, token) =>
    createPropertyTypeRecord(body as CreatePropertyTypeData["body"], token),
  );
}

export async function patchPropertyType(
  request: NextRequest,
  { params }: { params: Promise<{ typeId: string }> },
) {
  const { typeId } = await params;
  return propertyTypeMutation(request, (body, token) =>
    updatePropertyTypeRecord(typeId, body as UpdatePropertyTypeData["body"], token),
  );
}

export async function postPropertyTypeArchive(
  request: NextRequest,
  { params }: { params: Promise<{ typeId: string }> },
) {
  const { typeId } = await params;
  return propertyTypeMutation(
    request,
    (_body, token) => archivePropertyTypeRecord(typeId, token),
    "none",
  );
}
