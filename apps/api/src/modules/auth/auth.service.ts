import { Inject, Injectable } from "@nestjs/common";
import {
  AUTH_REPOSITORY,
  type AuthRepositoryPort,
} from "./interfaces/auth-repository.interface.js";
import { PASSWORD_HASHER, type PasswordHasher } from "./interfaces/password-hasher.interface.js";
import { SESSION_TOKENS, type SessionTokens } from "./interfaces/session-tokens.interface.js";

const sessionLifetimeMs = 8 * 60 * 60 * 1000;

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
    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !password ||
      Buffer.byteLength(password) > 1024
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
    const expiresAt = new Date(createdAt.getTime() + sessionLifetimeMs);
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
}
