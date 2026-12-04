import { Module } from "@nestjs/common";
import { PasswordHasherModule } from "../../platform/password-hasher/password-hasher.module.js";
import { OpaqueInvitationTokens } from "./adapters/invitation-token.js";
import { INVITATION_TOKENS } from "./interfaces/invitation-tokens.interface.js";
import { USER_REPOSITORY } from "./interfaces/user-repository.interface.js";
import { UserRepository } from "./user.repository.js";
import { UserService } from "./user.service.js";

@Module({
  imports: [PasswordHasherModule],
  providers: [
    UserService,
    { provide: USER_REPOSITORY, useClass: UserRepository },
    { provide: INVITATION_TOKENS, useClass: OpaqueInvitationTokens },
  ],
})
export class UserModule {}
