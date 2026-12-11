import type { AccountLinkPurpose } from "./account-link-tokens.interface.js";
import type {
  INTERNAL_USER_STATUSES,
  MANAGED_ACCOUNT_ROLES,
  MANAGED_ACCOUNT_STATUSES,
} from "../user.constants.js";

export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

export type ManagedAccountStatus = (typeof MANAGED_ACCOUNT_STATUSES)[number];
export type ManagedAccountRole = (typeof MANAGED_ACCOUNT_ROLES)[number];
type InternalUserStatus = (typeof INTERNAL_USER_STATUSES)[number];

interface AccountLinkIssue {
  tokenDigest: Uint8Array<ArrayBuffer>;
  validForMs: number;
  correlationId: string;
}

export interface InvitationAction {
  userId: string;
  actorId: string;
  actorSessionId?: string;
  correlationId: string;
}

export type InvitationIssue = InvitationAction & AccountLinkIssue;
export interface InvitationCancellation extends InvitationAction {
  invitationId: string;
}
export type InvitationActionDenial =
  | "not-invited"
  | "invalid-actor"
  | "invalid-session"
  | "forbidden";
export type InvitationCancellationResult = InvitationActionDenial | "cancelled" | "unchanged";
export type InvitationAuthorization = (actor: CapabilityContext, targetRole?: string) => boolean;

export interface PasswordResetIssue extends AccountLinkIssue {
  email: string;
}

export type InvitationIssueResult =
  | { status: "issued"; email: string; expiresAt: Date }
  | {
      status: InvitationActionDenial | "already-issued";
    };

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
  status: ManagedAccountStatus;
  correlationId: string;
}

export interface AccountRoleChange {
  actorId: string;
  actorSessionId: string;
  userId: string;
  role: ManagedAccountRole;
  correlationId: string;
}

export type AccountRoleChangeResult =
  | "changed"
  | "unchanged"
  | "invalid-session"
  | "forbidden"
  | "not-found"
  | "role-unavailable";

export interface CreateBackOfficeAccount {
  actorId: string;
  actorSessionId: string;
  displayName: string;
  email: string;
  role: ManagedAccountRole;
  correlationId: string;
}

export type CreateBackOfficeAccountResult =
  | { status: "created"; id: string }
  | { status: "invalid-session" | "forbidden" | "role-unavailable" | "duplicate-email" };

export interface CapabilityContext {
  actorRole: string;
  hasRoleCapability: boolean;
  userGrant: "ALLOW" | "DENY" | undefined;
}

export interface UserListQuery {
  status?: InternalUserStatus | undefined;
  page: number;
  pageSize: number;
}

export interface UserListRecord {
  id: string;
  displayName: string;
  email: string;
  status: InternalUserStatus;
  role: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserListResult {
  records: UserListRecord[];
  totalItems: number;
}

export interface AccountStatusTarget {
  role: string;
  status: InternalUserStatus;
  hasPassword: boolean;
}

export interface AccountStatusContext extends CapabilityContext {
  target: AccountStatusTarget | null;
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
  readPropertySchemaGrant(
    input: { actorId: string; actorSessionId: string; userId: string },
    authorize: (actor: CapabilityContext, targetRole?: string) => boolean,
  ): Promise<
    | { status: "found"; record: PropertySchemaGrantRecord }
    | { status: "invalid-session" | "forbidden" | "not-found" }
  >;
  changePropertySchemaGrant(
    input: PropertySchemaGrantChange,
    authorize: (actor: CapabilityContext, targetRole?: string) => boolean,
  ): Promise<
    "changed" | "unchanged" | "invalid-session" | "forbidden" | "not-found" | "stale-grant"
  >;
  createBackOfficeAccount(
    input: CreateBackOfficeAccount,
    authorize: (actor: CapabilityContext, role: ManagedAccountRole) => boolean,
  ): Promise<CreateBackOfficeAccountResult>;
  findConfiguredAccountRoles(roles: readonly ManagedAccountRole[]): Promise<ManagedAccountRole[]>;
  listUsers(query: UserListQuery, roleScope?: readonly string[]): Promise<UserListResult>;
  findUsersWithPassword(userIds: string[]): Promise<Set<string>>;
  findOpenInvitationsByUser(userIds: string[], now: Date): Promise<Map<string, string>>;
  findCapabilityContext(userId: string, capabilityKey: string): Promise<CapabilityContext | null>;
  changeAccountStatus(
    input: AccountStatusChange,
    decide: (context: AccountStatusContext) => AccountStatusDecision,
  ): Promise<AccountStatusResult>;
  changeAccountRole(
    input: AccountRoleChange,
    authorize: (actor: CapabilityContext, role: string) => boolean,
  ): Promise<AccountRoleChangeResult>;
  issueInvitation(
    input: InvitationIssue,
    canInvite: InvitationAuthorization,
  ): Promise<InvitationIssueResult>;
  cancelInvitation(
    input: InvitationCancellation,
    canCancel: InvitationAuthorization,
  ): Promise<InvitationCancellationResult>;
  issuePasswordReset(input: PasswordResetIssue): Promise<{ email: string; expiresAt: Date } | null>;
  findUserForPasswordLink(
    tokenDigest: Uint8Array<ArrayBuffer>,
    purpose: AccountLinkPurpose,
    now: Date,
  ): Promise<{ userId: string } | null>;
  redeemPasswordLink(input: PasswordLinkRedemption): Promise<boolean>;
}

export interface PropertySchemaGrantRecord {
  userId: string;
  displayName: string;
  email: string;
  status: InternalUserStatus;
  createdAt: Date;
  updatedAt: Date;
  roleDefault: boolean;
  override: "DEFAULT" | "ALLOW" | "DENY";
  grantCreatedAt: Date | null;
  grantUpdatedAt: Date | null;
}
export interface PropertySchemaGrantChange {
  actorId: string;
  actorSessionId: string;
  userId: string;
  correlationId: string;
  mode: "DEFAULT" | "DENY";
  expectedOverride: "DEFAULT" | "ALLOW" | "DENY";
}
