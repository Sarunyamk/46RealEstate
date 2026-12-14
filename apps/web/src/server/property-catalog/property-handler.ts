import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { CreatePropertyData } from "@46/api-client";
import { z } from "zod";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { createCatalogProperty, fetchCatalogTypes } from "@/server/api/properties";
import { privateResponse } from "@/server/auth/bff";
import { postCatalogMutation } from "./catalog-mutation";
import { requestSessionToken } from "@/server/auth/session";
const mutationStatuses = new Set([201, 400, 401, 403, 404, 409, 415, 503]);
const choicesQuery = z.strictObject(backOfficePageQuery);
export async function postProperty(request: NextRequest) {
  return postCatalogMutation(
    request,
    (body, token) => createCatalogProperty(body as CreatePropertyData["body"], token),
    mutationStatuses,
  );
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
