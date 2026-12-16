import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { WritePropertyAttributesData } from "@46/api-client";
import { requestSessionToken } from "@/server/auth/session";
import { privateResponse } from "@/server/auth/bff";
import { propertyEditorIdSchema } from "@/features/property-catalog/forms/property-editor.schema";
import { propertyAttributeQuerySchema } from "@/features/property-catalog/schemas/property-attribute-view.schema";
import { projectPropertyAttributeEditor } from "@/features/property-catalog/schemas/property-attribute-editor.schema";
import {
  fetchCatalogPropertyAttributes,
  writeCatalogPropertyAttributes,
} from "@/server/api/property-attributes";
import { catalogMutation } from "./catalog-mutation";
import {
  PROPERTY_ATTRIBUTES_MAX_BODY_BYTES,
  PROPERTY_ATTRIBUTES_WRITE_STATUSES,
  PROPERTY_ATTRIBUTES_READ_STATUSES,
} from "./property-attributes-http.constants";
type Context = { params: Promise<{ propertyId: string }> };
export async function getPropertyAttributes(request: NextRequest, context: Context) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
  const query = propertyAttributeQuerySchema
    .omit({ edit: true, updated: true })
    .safeParse(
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
  try {
    const result = await fetchCatalogPropertyAttributes(id.data, query.data, token);
    if (result.response?.ok && result.data) {
      const projected = projectPropertyAttributeEditor(result.data);
      return projected.success
        ? NextResponse.json(projected.data, { headers: { "cache-control": "no-store" } })
        : privateResponse(503);
    }
    return privateResponse(
      result.response && PROPERTY_ATTRIBUTES_READ_STATUSES.has(result.response.status)
        ? result.response.status
        : 503,
    );
  } catch {
    return privateResponse(503);
  }
}
export async function patchPropertyAttributes(request: NextRequest, context: Context) {
  return catalogMutation(
    request,
    async (body, token) => {
      const id = propertyEditorIdSchema.safeParse((await context.params).propertyId);
      if (!id.success || request.nextUrl.searchParams.size)
        return { response: new Response(null, { status: 400 }) };
      return writeCatalogPropertyAttributes(
        id.data,
        body as WritePropertyAttributesData["body"],
        token,
      );
    },
    PROPERTY_ATTRIBUTES_WRITE_STATUSES,
    PROPERTY_ATTRIBUTES_MAX_BODY_BYTES,
  );
}
