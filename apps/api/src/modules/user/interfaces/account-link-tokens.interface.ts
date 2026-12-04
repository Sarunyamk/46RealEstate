export const ACCOUNT_LINK_TOKENS = Symbol("ACCOUNT_LINK_TOKENS");

export type AccountLinkPurpose = "INVITATION" | "PASSWORD_RESET";

export interface AccountLinkTokens {
  issue(): { token: string; digest: Uint8Array<ArrayBuffer> };
  digest(token: string): Uint8Array<ArrayBuffer> | undefined;
}
