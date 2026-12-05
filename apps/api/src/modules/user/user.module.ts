import { Module } from "@nestjs/common";
import { AuthModule } from "#api/modules/auth/auth.module";
import { AppConfigService } from "#api/platform/config/app-config.service";
import { PasswordHasherModule } from "#api/platform/password-hasher/password-hasher.module";
import { LocalAccountLinkInbox } from "./adapters/local-account-link-inbox.js";
import { OpaqueAccountLinkTokens } from "./adapters/opaque-account-link-tokens.js";
import { ACCOUNT_LINK_DELIVERY } from "./interfaces/account-link-delivery.interface.js";
import { ACCOUNT_LINK_TOKENS } from "./interfaces/account-link-tokens.interface.js";
import { USER_REPOSITORY } from "./interfaces/user-repository.interface.js";
import { UserInvitationLimit } from "./user-invitation-limit.js";
import { UserPasswordResetLimit } from "./user-password-reset-limit.js";
import { UserRepository } from "./user.repository.js";
import { UserController } from "./user.controller.js";
import { UserService } from "./user.service.js";

@Module({
  imports: [AuthModule, PasswordHasherModule],
  controllers: [UserController],
  providers: [
    UserService,
    UserInvitationLimit,
    UserPasswordResetLimit,
    { provide: USER_REPOSITORY, useClass: UserRepository },
    { provide: ACCOUNT_LINK_TOKENS, useClass: OpaqueAccountLinkTokens },
    {
      provide: ACCOUNT_LINK_DELIVERY,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => {
        const { appEnv } = config.http;
        return appEnv === "development" || appEnv === "test" ? new LocalAccountLinkInbox() : null;
      },
    },
  ],
  exports: [UserService],
})
export class UserModule {}
