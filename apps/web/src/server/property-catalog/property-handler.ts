import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { CreatePropertyData } from "@46/api-client";
import { z } from "zod";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { createCatalogProperty, fetchCatalogTypes } from "@/server/api/properties";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";
const MAX_CATALOG_BODY_BYTES = 4096;
const mutationStatuses = new Set([201, 400, 401, 403, 404, 409, 415, 503]);
const choicesQuery = z.strictObject(backOfficePageQuery);
export async function postProperty(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, MAX_CATALOG_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await createCatalogProperty(parsed.body as CreatePropertyData["body"], token);
    const status = result.response?.status;
    return privateResponse(status && mutationStatuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
export async function getCatalogTypeChoices(request: NextRequest) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const entries = [...request.nextUrl.searchParams.entries()];
  if (new Set(entries.map(([key]) => key)).size !== entries.length) return privateResponse(400);
  const query = choicesQuery.safeParse(Object.fromEntries(entries));
  if (!query.success) return privateResponse(400);
  try {
    const result = await fetchCatalogTypes(query.data, token);
    if (result.response?.ok && result.data) {
      const projected = propertyTypeChoicePageSchema.safeParse(result.data);
      return projected.success
        ? NextResponse.json(projected.data, { headers: { "cache-control": "no-store" } })
        : privateResponse(503);
    }
    const status = result.response?.status;
    return privateResponse(status && [400, 401, 403].includes(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
