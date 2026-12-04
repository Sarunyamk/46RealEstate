export const PASSWORD_HASHER = Symbol("PASSWORD_HASHER");

export type PasswordVerification = { verified: false } | { verified: true; needsRehash: boolean };

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, storedHash: string | null): Promise<PasswordVerification>;
}
