import "server-only";
import type { CreateBackOfficeAccountData } from "@46/api-client";
import type { NextRequest } from "next/server";
import { createAccount } from "@/server/api/users";
import { isSameOrigin, privateResponse, readJsonMutation } from "@/server/auth/bff";
import { requestSessionToken } from "@/server/auth/session";

const MAX_ACCOUNT_CREATE_BODY_BYTES = 2048;

export async function postCreateAccount(request: NextRequest) {
  if (!isSameOrigin(request)) return privateResponse(403);
  const token = requestSessionToken(request);
  if (!token) return privateResponse(401);
  const parsed = await readJsonMutation(request, MAX_ACCOUNT_CREATE_BODY_BYTES);
  if (!parsed.ok) return privateResponse(parsed.status);

  try {
    const result = await createAccount(parsed.body as CreateBackOfficeAccountData["body"], token);
    switch (result.response?.status) {
      case 201:
      case 400:
      case 401:
      case 403:
      case 409:
        return privateResponse(result.response.status);
      default:
        return privateResponse(503);
    }
  } catch {
    return privateResponse(503);
  }
}
