import { Module } from "@nestjs/common";
import { PasswordHasherModule } from "#api/platform/password-hasher/password-hasher.module";
import { OpaqueSessionTokens } from "./adapters/opaque-session-tokens.js";
import { AuthLoginLimit } from "./auth-login-limit.js";
import { AuthController } from "./auth.controller.js";
import { AuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";
import { JsonBodyGuard } from "./guards/json-body.guard.js";
import { SessionGuard } from "./guards/session.guard.js";
import { AUTH_REPOSITORY } from "./interfaces/auth-repository.interface.js";
import { SESSION_TOKENS } from "./interfaces/session-tokens.interface.js";

@Module({
  imports: [PasswordHasherModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthLoginLimit,
    JsonBodyGuard,
    SessionGuard,
    { provide: AUTH_REPOSITORY, useClass: AuthRepository },
    { provide: SESSION_TOKENS, useClass: OpaqueSessionTokens },
  ],
  exports: [AuthService, SessionGuard, JsonBodyGuard],
})
export class AuthModule {}
