import "server-only";
import {
  acceptInvitation,
  cancelInvitation,
  changeAccountStatus,
  completePasswordReset,
  createBackOfficeAccount,
  issueInvitation,
  listUsers,
  requestPasswordReset,
  type ChangeAccountStatusData,
  type CompletePasswordResetData,
  type CreateBackOfficeAccountData,
  type AcceptInvitationData,
  type ListUsersData,
  type ListUsersResponse,
  type RequestPasswordResetData,
} from "@46/api-client";
import { readBackOfficeSessionToken } from "@/server/auth/session";
import { getNestApiOptions } from "./config";

export function submitInvitationAcceptance(body: AcceptInvitationData["body"]) {
  return acceptInvitation({ ...getNestApiOptions(), body });
}

export function requestAccountPasswordReset(body: RequestPasswordResetData["body"]) {
  return requestPasswordReset({ ...getNestApiOptions(), body });
}

export function completeAccountPasswordReset(body: CompletePasswordResetData["body"]) {
  return completePasswordReset({ ...getNestApiOptions(), body });
}

export function sendAccountInvitation(userId: string, token: string) {
  return issueInvitation({ ...getNestApiOptions(), auth: token, path: { userId } });
}

export function revokeAccountInvitation(userId: string, invitationId: string, token: string) {
  return cancelInvitation({ ...getNestApiOptions(), auth: token, path: { userId, invitationId } });
}

export function createAccount(body: CreateBackOfficeAccountData["body"], token: string) {
  return createBackOfficeAccount({ ...getNestApiOptions(), auth: token, body });
}

type AccountListResult =
  | { status: "ok"; data: ListUsersResponse }
  | { status: "signed-out" | "forbidden" | "invalid-query" | "unavailable" };

export function patchAccountStatus(
  userId: string,
  body: ChangeAccountStatusData["body"],
  token: string,
) {
  return changeAccountStatus({ ...getNestApiOptions(), auth: token, path: { userId }, body });
}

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
