import { Inject, Injectable } from "@nestjs/common";
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from "../../platform/password-hasher/interfaces/password-hasher.interface.js";
import {
  NEW_PASSWORD_MIN_CHARACTERS,
  PASSWORD_MAX_BYTES,
} from "../../platform/password-hasher/password.constants.js";
import {
  INVITATION_TOKENS,
  type InvitationTokens,
} from "./interfaces/invitation-tokens.interface.js";
import {
  USER_REPOSITORY,
  type UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";

interface AcceptInvitationInput {
  token: string;
  password: string;
  correlationId: string;
}

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PASSWORD_HASHER) private readonly passwords: PasswordHasher,
    @Inject(INVITATION_TOKENS) private readonly invitations: InvitationTokens,
  ) {}

  async acceptInvitation({
    token,
    password,
    correlationId,
  }: AcceptInvitationInput): Promise<"accepted" | "invalid-invitation" | "invalid-password"> {
    if (
      Buffer.byteLength(password) > PASSWORD_MAX_BYTES ||
      Array.from(password).length < NEW_PASSWORD_MIN_CHARACTERS
    ) {
      return "invalid-password";
    }
    const tokenDigest = this.invitations.digest(token);
    if (!tokenDigest) return "invalid-invitation";

    const user = await this.users.findInvitedUser(tokenDigest, new Date());
    if (!user) return "invalid-invitation";

    const passwordHash = await this.passwords.hash(password);
    const accepted = await this.users.acceptInvitation({
      userId: user.userId,
      tokenDigest,
      passwordHash,
      correlationId,
    });
    return accepted ? "accepted" : "invalid-invitation";
  }
}
