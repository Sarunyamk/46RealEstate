import { Inject, Injectable } from "@nestjs/common";
import {
  INTERNAL_EMAIL_MAX_LENGTH,
  normalizeInternalEmail,
} from "#api/platform/identity/internal-email";
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from "#api/platform/password-hasher/interfaces/password-hasher.interface";
import { PASSWORD_MAX_BYTES } from "#api/platform/password-hasher/password.constants";
import { SESSION_LIFETIME_MS } from "./auth.constants.js";
import {
  AUTH_REPOSITORY,
  type AuthRepositoryPort,
} from "./interfaces/auth-repository.interface.js";
import { SESSION_TOKENS, type SessionTokens } from "./interfaces/session-tokens.interface.js";

interface LoginInput {
  email: string;
  password: string;
  previousToken?: string;
}

export type LoginResult =
  | { authenticated: false }
  | { authenticated: true; token: string; expiresAt: Date };

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_REPOSITORY) private readonly repository: AuthRepositoryPort,
    @Inject(PASSWORD_HASHER) private readonly passwords: PasswordHasher,
    @Inject(SESSION_TOKENS) private readonly tokens: SessionTokens,
  ) {}

  async login({ email, password, previousToken }: LoginInput): Promise<LoginResult> {
    const normalizedEmail = normalizeInternalEmail(email);
    if (
      !normalizedEmail ||
      normalizedEmail.length > INTERNAL_EMAIL_MAX_LENGTH ||
      !password ||
      Buffer.byteLength(password) > PASSWORD_MAX_BYTES
    ) {
      return { authenticated: false };
    }

    const account = await this.repository.findAccount(normalizedEmail);
    const storedHash = account?.isActive ? account.passwordHash : null;
    const verification = await this.passwords.verify(password, storedHash);
    if (!account || !storedHash || !verification.verified) return { authenticated: false };

    const replacementPasswordHash = verification.needsRehash
      ? await this.passwords.hash(password)
      : undefined;
    const { token, digest } = this.tokens.issue();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + SESSION_LIFETIME_MS);
    const saved = await this.repository.createSession({
      userId: account.id,
      expectedPasswordHash: storedHash,
      replacementPasswordHash,
      digest,
      previousDigest: previousToken === undefined ? undefined : this.tokens.digest(previousToken),
      createdAt,
      expiresAt,
    });
    return saved ? { authenticated: true, token, expiresAt } : { authenticated: false };
  }

  async getSession(token: string) {
    const digest = this.tokens.digest(token);
    return digest ? this.repository.findSession(digest, new Date()) : null;
  }

  async logout(token: string) {
    const digest = this.tokens.digest(token);
    if (digest) await this.repository.revokeSession(digest, new Date());
  }
}
