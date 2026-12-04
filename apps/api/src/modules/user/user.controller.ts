import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  Res,
  SerializeOptions,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { ServerResponse } from "node:http";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { ApiChangeAccountStatus } from "./openapi/account-status.openapi.js";
import { ApiListUsers } from "./openapi/user-list.openapi.js";
import {
  accountStatusRequestSchema,
  type AccountStatusRequest,
} from "./schemas/account-status.schema.js";
import {
  userListQuerySchema,
  userListResponseSchema,
  type UserListRequest,
} from "./schemas/user-list.schema.js";
import { UserService } from "./user.service.js";

@Controller("api/v1/admin/users")
@UseGuards(SessionGuard)
export class UserController {
  constructor(private readonly users: UserService) {}

  @Get()
  @ApiListUsers()
  @SerializeOptions({ schema: userListResponseSchema })
  async listUsers(
    @Query({ schema: userListQuerySchema }) query: UserListRequest,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.users.listUsers(session.userId, query);
    if (!result) throw new ForbiddenException();
    return {
      ...result,
      items: result.items.map(({ createdAt, updatedAt, ...account }) => ({
        ...account,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      })),
    };
  }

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
