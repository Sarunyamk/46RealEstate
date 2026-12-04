import { Module } from "@nestjs/common";
import { AppConfigService } from "../../platform/config/app-config.service.js";
import { PasswordHasherModule } from "../../platform/password-hasher/password-hasher.module.js";
import { OpaqueInvitationTokens } from "./adapters/invitation-token.js";
import { LocalInvitationInbox } from "./adapters/local-invitation-inbox.js";
import { INVITATION_DELIVERY } from "./interfaces/invitation-delivery.interface.js";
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
    {
      provide: INVITATION_DELIVERY,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        const { appEnv } = config.http;
        return appEnv === "development" || appEnv === "test" ? new LocalInvitationInbox() : null;
      },
    },
  ],
})
export class UserModule {}
