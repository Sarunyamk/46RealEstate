import type { AccountLinkPurpose } from "./account-link-tokens.interface.js";
import type { INTERNAL_USER_STATUSES, MANAGED_ACCOUNT_STATUSES } from "../user.constants.js";

export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

interface AccountLinkIssue {
  tokenDigest: Uint8Array<ArrayBuffer>;
  validForMs: number;
  correlationId: string;
}

export interface InvitationIssue extends AccountLinkIssue {
  userId: string;
  actorId: string;
}

export interface PasswordResetIssue extends AccountLinkIssue {
  email: string;
}

export type InvitationIssueResult =
  | { status: "issued"; email: string; expiresAt: Date }
  | { status: "not-invited" | "already-issued" | "invalid-actor" };

export interface PasswordLinkRedemption {
  purpose: AccountLinkPurpose;
  userId: string;
  tokenDigest: Uint8Array<ArrayBuffer>;
  passwordHash: string;
  correlationId: string;
}

export interface AccountStatusChange {
  actorId: string;
  actorSessionId?: string;
  userId: string;
  status: (typeof MANAGED_ACCOUNT_STATUSES)[number];
  correlationId: string;
}

export interface CapabilityContext {
  actorRole: string;
  hasRoleCapability: boolean;
  userGrant: "ALLOW" | "DENY" | undefined;
}

export interface UserListQuery {
  status?: (typeof INTERNAL_USER_STATUSES)[number] | undefined;
  page: number;
  pageSize: number;
}

export interface UserListRecord {
  id: string;
  displayName: string;
  email: string;
  status: (typeof INTERNAL_USER_STATUSES)[number];
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AccountStatusContext extends CapabilityContext {
  target: {
    role: string;
    status: "INVITED" | "ACTIVE" | "DISABLED";
    hasPassword: boolean;
  } | null;
}

export type AccountStatusDecision =
  | "apply"
  | "forbidden"
  | "invalid-status"
  | "unchanged"
  | "not-found";
export type AccountStatusResult =
  | Exclude<AccountStatusDecision, "apply">
  | "changed"
  | "invalid-session";

export interface UserRepositoryPort {
  listUsers(query: UserListQuery, roleScope?: readonly string[]): Promise<UserListRecord[]>;
  findCapabilityContext(userId: string, capabilityKey: string): Promise<CapabilityContext | null>;
  changeAccountStatus(
    input: AccountStatusChange,
    decide: (context: AccountStatusContext) => AccountStatusDecision,
  ): Promise<AccountStatusResult>;
  issueInvitation(input: InvitationIssue): Promise<InvitationIssueResult>;
  issuePasswordReset(input: PasswordResetIssue): Promise<{ email: string; expiresAt: Date } | null>;
  findUserForPasswordLink(
    tokenDigest: Uint8Array<ArrayBuffer>,
    purpose: AccountLinkPurpose,
    now: Date,
  ): Promise<{ userId: string } | null>;
  redeemPasswordLink(input: PasswordLinkRedemption): Promise<boolean>;
}
