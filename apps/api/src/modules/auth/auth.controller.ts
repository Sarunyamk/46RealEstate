import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  SerializeOptions,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { AuthLoginLimit } from "./auth-login-limit.js";
import { AuthService } from "./auth.service.js";
import { Public } from "./decorators/public.decorator.js";
import { CurrentSession, ExistingSessionToken } from "./decorators/session.decorator.js";
import { JsonBodyGuard } from "./guards/json-body.guard.js";
import { SessionGuard } from "./guards/session.guard.js";
import type { CurrentSessionData } from "./guards/session.guard.js";
import { ApiAuthController, ApiLogin, ApiLogout, ApiSession } from "./openapi/auth.openapi.js";
import {
  loginRequestSchema,
  loginResponseSchema,
  sessionResponseSchema,
} from "./schemas/auth.schema.js";
import type { LoginRequest } from "./schemas/auth.schema.js";

@ApiAuthController()
@Controller("api/v1/admin/auth")
@UseGuards(SessionGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly loginLimit: AuthLoginLimit,
  ) {}

  @Post("login")
  @Public()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.OK)
  @ApiLogin()
  @SerializeOptions({ schema: loginResponseSchema })
  async login(
    @Body({ schema: loginRequestSchema }) body: LoginRequest,
    @ExistingSessionToken() previousToken?: string,
  ) {
    const result = await this.loginLimit.run(body.email, () =>
      this.auth.login({ ...body, previousToken }),
    );
    if (!result.authenticated) throw new UnauthorizedException();
    return { token: result.token, expiresAt: result.expiresAt.toISOString() };
  }

  @Get("session")
  @ApiSession()
  @SerializeOptions({ schema: sessionResponseSchema })
  getSession(@CurrentSession() session: CurrentSessionData) {
    return { expiresAt: session.expiresAt.toISOString() };
  }

  @Post("logout")
  @ApiLogout()
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@CurrentSession() session: CurrentSessionData) {
    await this.auth.logout(session.token);
  }
}
