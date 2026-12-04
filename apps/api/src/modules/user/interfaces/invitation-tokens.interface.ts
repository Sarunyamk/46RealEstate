export const INVITATION_TOKENS = Symbol("INVITATION_TOKENS");

export interface InvitationTokens {
  digest(token: string): Uint8Array<ArrayBuffer> | undefined;
}
