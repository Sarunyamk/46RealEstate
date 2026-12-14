import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { backOfficePageQuery } from "@/features/identity/back-office-table-query";
import { privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";
const querySchema = z.strictObject(backOfficePageQuery);
export async function getCatalogChoices<Projection>(
  request: NextRequest,
  load: (
    query: z.output<typeof querySchema>,
    token: string,
  ) => Promise<{ data?: unknown; response?: Response | undefined }>,
  project: (data: unknown) => Projection | null,
) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const entries = [...request.nextUrl.searchParams.entries()];
  if (new Set(entries.map(([key]) => key)).size !== entries.length) return privateResponse(400);
  const query = querySchema.safeParse(Object.fromEntries(entries));
  if (!query.success) return privateResponse(400);
  try {
    const result = await load(query.data, token);
    if (result.response?.ok && result.data) {
      const view = project(result.data);
      return view
        ? NextResponse.json(view, { headers: { "cache-control": "no-store" } })
        : privateResponse(503);
    }
    const status = result.response?.status;
    return privateResponse(status && [400, 401, 403].includes(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
