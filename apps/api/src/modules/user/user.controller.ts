import {
  BadRequestException,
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
  Post,
  Query,
  ServiceUnavailableException,
  SerializeOptions,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { Public } from "#api/modules/auth/decorators/public.decorator";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import { ApiChangeAccountStatus } from "./openapi/account-status.openapi.js";
import { ApiAcceptInvitation } from "./openapi/invitation-acceptance.openapi.js";
import { ApiIssueInvitation } from "./openapi/invitation-issue.openapi.js";
import { ApiListUsers } from "./openapi/user-list.openapi.js";
import {
  accountStatusRequestSchema,
  type AccountStatusRequest,
} from "./schemas/account-status.schema.js";
import {
  invitationAcceptanceSchema,
  type InvitationAcceptanceRequest,
} from "./schemas/invitation-acceptance.schema.js";
import {
  userListQuerySchema,
  userListResponseSchema,
  type UserListRequest,
} from "./schemas/user-list.schema.js";
import { UserInvitationLimit } from "./user-invitation-limit.js";
import { UserService } from "./user.service.js";

@Controller("api/v1/admin/users")
@UseGuards(SessionGuard)
export class UserController {
  constructor(
    private readonly users: UserService,
    private readonly invitationLimit: UserInvitationLimit,
  ) {}

  @Post("invitations/accept")
  @Public()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAcceptInvitation()
  async acceptInvitation(
    @Body({ schema: invitationAcceptanceSchema }) body: InvitationAcceptanceRequest,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.invitationLimit.run(body.token, () =>
      this.users.acceptInvitation({ ...body, correlationId }),
    );
    if (result === "invalid-invitation") throw new UnauthorizedException();
    if (result === "invalid-password") throw new BadRequestException();
  }

  @Post(":userId/invitations")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiIssueInvitation()
  async issueInvitation(
    @Param("userId", ParseUUIDPipe) userId: string,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.issueInvitation({
      userId: userId.toLowerCase(),
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result) {
      case "issued":
        return;
      case "invalid-actor":
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "delivery-unavailable":
        throw new ServiceUnavailableException();
      case "not-invited":
      case "already-issued":
        throw new ConflictException();
    }
  }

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
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.changeAccountStatus({
      actorId: session.userId,
      actorSessionId: session.id,
      userId: userId.toLowerCase(),
      status: body.status,
      correlationId,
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
