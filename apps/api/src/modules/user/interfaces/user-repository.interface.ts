import type { AccountLinkPurpose } from "./account-link-tokens.interface.js";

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
  userId: string;
  status: "ACTIVE" | "DISABLED";
  correlationId: string;
}

export interface CapabilityContext {
  actorRole: string;
  hasRoleCapability: boolean;
  userGrant: "ALLOW" | "DENY" | undefined;
}

export interface AccountStatusContext extends CapabilityContext {
  targetRole: string;
  targetStatus: "INVITED" | "ACTIVE" | "DISABLED";
  targetHasPassword: boolean;
}

export type AccountStatusDecision = "apply" | "forbidden" | "invalid-status" | "unchanged";
export type AccountStatusResult = Exclude<AccountStatusDecision, "apply"> | "changed" | "not-found";

export interface UserRepositoryPort {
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
