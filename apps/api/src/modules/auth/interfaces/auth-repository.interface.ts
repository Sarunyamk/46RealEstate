export const AUTH_REPOSITORY = Symbol("AUTH_REPOSITORY");

export interface LoginAccount {
  id: string;
  passwordHash: string | null;
  isActive: boolean;
}

export interface LoginSessionWrite {
  userId: string;
  expectedPasswordHash: string;
  replacementPasswordHash?: string;
  digest: Uint8Array<ArrayBuffer>;
  previousDigest?: Uint8Array<ArrayBuffer>;
  createdAt: Date;
  expiresAt: Date;
}

export interface AuthRepositoryPort {
  findAccount(email: string): Promise<LoginAccount | null>;
  createSession(input: LoginSessionWrite): Promise<boolean>;
  findSession(
    digest: Uint8Array<ArrayBuffer>,
    now: Date,
  ): Promise<{ id: string; userId: string; expiresAt: Date } | null>;
  revokeSession(digest: Uint8Array<ArrayBuffer>, now: Date): Promise<void>;
}
