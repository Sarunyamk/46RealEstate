export const USER_REPOSITORY = Symbol("USER_REPOSITORY");

export interface InvitationAcceptance {
  userId: string;
  tokenDigest: Uint8Array<ArrayBuffer>;
  passwordHash: string;
  correlationId: string;
}

export interface UserRepositoryPort {
  findInvitedUser(
    tokenDigest: Uint8Array<ArrayBuffer>,
    now: Date,
  ): Promise<{ userId: string } | null>;
  acceptInvitation(input: InvitationAcceptance): Promise<boolean>;
}
