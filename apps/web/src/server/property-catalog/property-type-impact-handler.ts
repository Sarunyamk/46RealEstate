import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { PreviewPropertyTypeChangeData } from "@46/api-client";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";
import { propertyEditorIdSchema } from "@/features/property-catalog/forms/property-editor.schema";
import {
  propertyTypeImpactSchema,
  propertyTypeImpactQuerySchema,
} from "@/features/property-catalog/schemas/property-type-impact.schema";
import { fetchPropertyTypeImpact } from "@/server/api/property-type-impact";
import { PROPERTY_TYPE_IMPACT_STATUSES } from "./property-type-impact-http.constants";

export async function postPropertyTypeImpact(
  request: NextRequest,
  context: { params: Promise<{ propertyId: string }> },
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
  const query = propertyTypeImpactQuerySchema.safeParse(
    Object.fromEntries(
      [...request.nextUrl.searchParams.keys()].map((key) => [
        key,
        request.nextUrl.searchParams.getAll(key).length > 1
          ? request.nextUrl.searchParams.getAll(key)
          : request.nextUrl.searchParams.get(key),
      ]),
    ),
  );
  if (!id.success || !query.success) return privateResponse(400);
  const body = await readJsonMutation(request, 4096);
  if (!body.ok) return privateResponse(body.status);
  try {
    const result = await fetchPropertyTypeImpact(
      id.data,
      body.body as PreviewPropertyTypeChangeData["body"],
      query.data,
      token,
    );
    if (result.response?.ok && result.data) {
      const projected = propertyTypeImpactSchema.safeParse(result.data);
      return projected.success && result.data.propertyId === id.data
        ? NextResponse.json(projected.data, { headers: { "cache-control": "no-store" } })
        : privateResponse(503);
    }
    const status = result.response?.status;
    return privateResponse(status && PROPERTY_TYPE_IMPACT_STATUSES.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
