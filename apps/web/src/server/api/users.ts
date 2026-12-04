import "server-only";
import { listUsers, type ListUsersData, type ListUsersResponse } from "@46/api-client";
import { readBackOfficeSessionToken } from "@/server/auth/session";
import { getNestApiOptions } from "./config";

type AccountListResult =
  | { status: "ok"; data: ListUsersResponse }
  | { status: "signed-out" | "forbidden" | "invalid-query" | "unavailable" };

export async function readBackOfficeUsers(
  query: ListUsersData["query"],
): Promise<AccountListResult> {
  const token = await readBackOfficeSessionToken();
  if (!token) return { status: "signed-out" };
  try {
    const result = await listUsers({ ...getNestApiOptions(), auth: token, query });
    if (result.response?.ok && result.data) return { status: "ok", data: result.data };
    switch (result.response?.status) {
      case 400:
        return { status: "invalid-query" };
      case 401:
        return { status: "signed-out" };
      case 403:
        return { status: "forbidden" };
    }
  } catch {
    return { status: "unavailable" };
  }
  return { status: "unavailable" };
}
