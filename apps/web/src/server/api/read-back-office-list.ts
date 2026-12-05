import "server-only";
import { readBackOfficeSessionToken } from "@/server/auth/session";

type BackOfficeListResult<Data> =
  | { status: "ok"; data: Data }
  | { status: "signed-out" | "forbidden" | "invalid-query" | "unavailable" };

export async function readBackOfficeList<Data>(
  load:
    | ((token: string) => Promise<{ data?: Data | undefined; response?: Response | undefined }>)
    | null,
): Promise<BackOfficeListResult<Data>> {
  const token = await readBackOfficeSessionToken();
  if (!token) return { status: "signed-out" };
  if (!load) return { status: "invalid-query" };
  try {
    const result = await load(token);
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
