import { Module } from "@nestjs/common";
import { Argon2idPasswordHasher } from "./adapters/argon2id-password-hasher.js";
import { OpaqueSessionTokens } from "./adapters/opaque-session-tokens.js";
import { AuthLoginLimit } from "./auth-login-limit.js";
import { AuthController } from "./auth.controller.js";
import { AuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";
import { JsonBodyGuard } from "./guards/json-body.guard.js";
import { SessionGuard } from "./guards/session.guard.js";
import { AUTH_REPOSITORY } from "./interfaces/auth-repository.interface.js";
import { PASSWORD_HASHER } from "./interfaces/password-hasher.interface.js";
import { SESSION_TOKENS } from "./interfaces/session-tokens.interface.js";

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthLoginLimit,
    JsonBodyGuard,
    SessionGuard,
    { provide: AUTH_REPOSITORY, useClass: AuthRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2idPasswordHasher },
    { provide: SESSION_TOKENS, useClass: OpaqueSessionTokens },
  ],
})
export class AuthModule {}
