import "server-only";
import type { CreatePropertyTypeData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { createPropertyTypeRecord } from "@/server/api/property-types";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_BODY_BYTES = 4096;
const allowedStatuses = new Set([201, 400, 401, 403, 409, 415]);

export async function postPropertyType(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, MAX_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await createPropertyTypeRecord(
      parsed.body as CreatePropertyTypeData["body"],
      token,
    );
    const status = result.response?.status;
    return privateResponse(status !== undefined && allowedStatuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
