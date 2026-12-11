import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { propertyTypeChoicePageSchema } from "@/features/property-schema/forms/property-type-choice.schema";
import { fetchPropertyTypeChoices } from "@/server/api/property-types";
import { privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const querySchema = z.strictObject(backOfficePageQuery);
export async function getPropertyTypeChoices(request: NextRequest) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const entries = [...request.nextUrl.searchParams.entries()];
  if (new Set(entries.map(([key]) => key)).size !== entries.length) return privateResponse(400);
  const query = querySchema.safeParse(Object.fromEntries(entries));
  if (!query.success) return privateResponse(400);
  try {
    const result = await fetchPropertyTypeChoices(query.data, token);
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
