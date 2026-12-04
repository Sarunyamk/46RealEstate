export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

export interface InvitationIssue {
  userId: string;
  actorId: string;
  tokenDigest: Uint8Array<ArrayBuffer>;
  validForMs: number;
  correlationId: string;
}

export type InvitationIssueResult =
  | { status: "issued"; email: string; expiresAt: Date }
  | { status: "not-invited" | "already-issued" | "invalid-actor" };

export interface InvitationAcceptance {
  userId: string;
  tokenDigest: Uint8Array<ArrayBuffer>;
  passwordHash: string;
  correlationId: string;
}

export interface UserRepositoryPort {
  issueInvitation(input: InvitationIssue): Promise<InvitationIssueResult>;
  findInvitedUser(
    tokenDigest: Uint8Array<ArrayBuffer>,
    now: Date,
  ): Promise<{ userId: string } | null>;
  acceptInvitation(input: InvitationAcceptance): Promise<boolean>;
}
