import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { ServerResponse } from "node:http";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { ApiChangeAccountStatus } from "./openapi/account-status.openapi.js";
import {
  accountStatusRequestSchema,
  type AccountStatusRequest,
} from "./schemas/account-status.schema.js";
import { UserService } from "./user.service.js";

@Controller("api/v1/admin/users")
@UseGuards(SessionGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Patch(":userId/status")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JsonBodyGuard)
  @ApiChangeAccountStatus()
  async changeAccountStatus(
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body({ schema: accountStatusRequestSchema }) body: AccountStatusRequest,
    @CurrentSession() session: CurrentSessionData,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const result = await this.users.changeAccountStatus({
      actorId: session.userId,
      actorSessionId: session.id,
      userId: userId.toLowerCase(),
      status: body.status,
      correlationId: String(response.getHeader("x-correlation-id")),
    });
    switch (result) {
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
      case "invalid-status":
        throw new ConflictException();
      case "changed":
      case "unchanged":
        return;
    }
  }
}
