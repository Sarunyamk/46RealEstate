import "server-only";
import {
  acceptInvitation,
  cancelInvitation,
  changeAccountRole,
  changeAccountStatus,
  completePasswordReset,
  createBackOfficeAccount,
  issueInvitation,
  listUsers,
  readPropertySchemaGrant,
  changePropertySchemaGrant,
  type ChangePropertySchemaGrantData,
  requestPasswordReset,
  type ChangeAccountStatusData,
  type ChangeAccountRoleData,
  type CompletePasswordResetData,
  type CreateBackOfficeAccountData,
  type AcceptInvitationData,
  type ListUsersData,
  type ListUsersResponse,
  type RequestPasswordResetData,
} from "@46/api-client";
import { getNestApiOptions } from "./config";
import { readBackOfficeList } from "./read-back-office-list";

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

export function patchAccountStatus(
  userId: string,
  body: ChangeAccountStatusData["body"],
  token: string,
) {
  return changeAccountStatus({ ...getNestApiOptions(), auth: token, path: { userId }, body });
}

export function patchAccountRole(
  userId: string,
  body: ChangeAccountRoleData["body"],
  token: string,
) {
  return changeAccountRole({ ...getNestApiOptions(), auth: token, path: { userId }, body });
}

export function readBackOfficeUsers(query: ListUsersData["query"]) {
  return readBackOfficeList<ListUsersResponse>((token) =>
    listUsers({ ...getNestApiOptions(), auth: token, query }),
  );
}

export function readAccountSchemaGrant(userId: string, token: string) {
  return readPropertySchemaGrant({ ...getNestApiOptions(), auth: token, path: { userId } });
}

export function putAccountSchemaGrant(
  userId: string,
  body: ChangePropertySchemaGrantData["body"],
  token: string,
) {
  return changePropertySchemaGrant({ ...getNestApiOptions(), auth: token, path: { userId }, body });
}
