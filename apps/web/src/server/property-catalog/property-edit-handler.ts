import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { UpdatePropertyData } from "@46/api-client";
import { privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";
import {
  propertyEditorIdSchema,
  propertyEditorSchema,
} from "@/features/property-catalog/forms/property-editor.schema";
import { fetchCatalogProperty, updateCatalogProperty } from "@/server/api/properties";
import { catalogMutation } from "./catalog-mutation";
import { PROPERTY_DETAIL_STATUSES, PROPERTY_UPDATE_STATUSES } from "./property-edit-http.constants";
type Context = { params: Promise<{ propertyId: string }> };
export async function getPropertyDetail(request: NextRequest, context: Context) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
  if (!id.success || request.nextUrl.searchParams.size) return privateResponse(400);
  try {
    const result = await fetchCatalogProperty(id.data, token);
    if (result.response?.ok && result.data) {
      const parsed = propertyEditorSchema.safeParse(result.data);
      return parsed.success
        ? NextResponse.json(parsed.data, { headers: { "cache-control": "no-store" } })
        : privateResponse(503);
    }
    const status = result.response?.status;
    return privateResponse(status && PROPERTY_DETAIL_STATUSES.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
export async function putProperty(request: NextRequest, context: Context) {
  return catalogMutation(
    request,
    async (body, token) => {
      const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
      if (!id.success || request.nextUrl.searchParams.size)
        return { response: new Response(null, { status: 400 }) };
      return updateCatalogProperty(id.data, body as UpdatePropertyData["body"], token);
    },
    PROPERTY_UPDATE_STATUSES,
  );
}
