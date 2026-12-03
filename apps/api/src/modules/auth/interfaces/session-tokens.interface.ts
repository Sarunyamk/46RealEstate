export const SESSION_TOKENS = Symbol("SESSION_TOKENS");

export interface SessionTokens {
  issue(): { token: string; digest: Uint8Array<ArrayBuffer> };
  digest(token: string): Uint8Array<ArrayBuffer> | undefined;
}
