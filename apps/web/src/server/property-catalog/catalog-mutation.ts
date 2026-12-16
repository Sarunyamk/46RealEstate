import "server-only";
import type { NextRequest } from "next/server";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

// Shared private Catalog mutation boundary. The generated adapter owns the HTTP method/payload.
export async function catalogMutation(
  request: NextRequest,
  send: (body: unknown, token: string) => Promise<{ response?: Response | undefined }>,
  statuses: ReadonlySet<number>,
  maximumBytes = 4096,
) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, maximumBytes);
  if (!parsed.ok) return privateResponse(parsed.status);
  try {
    const result = await send(parsed.body, token);
    const status = result.response?.status;
    return privateResponse(status && statuses.has(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
export { catalogMutation as postCatalogMutation };
