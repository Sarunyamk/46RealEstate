import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { readAccountSchemaGrant } from "@/server/api/users";
import { privateResponse } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

export async function getUserSchemaGrant(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  try {
    const { userId } = await params;
    const result = await readAccountSchemaGrant(userId, token);
    if (result.data && result.response?.status === 200) {
      const { displayName, email, status, roleDefault, override, effective } = result.data;
      return NextResponse.json(
        { displayName, email, status, roleDefault, override, effective },
        { headers: { "cache-control": "no-store" } },
      );
    }
    const status = result.response?.status;
    return privateResponse(status && [400, 401, 403, 404].includes(status) ? status : 503);
  } catch {
    return privateResponse(503);
  }
}
