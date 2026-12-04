export const INVITATION_TOKENS = Symbol("INVITATION_TOKENS");

export interface InvitationTokens {
  issue(): { token: string; digest: Uint8Array<ArrayBuffer> };
  digest(token: string): Uint8Array<ArrayBuffer> | undefined;
}
