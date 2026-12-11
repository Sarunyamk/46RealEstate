import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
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
import { ApiCreateAccount } from "./openapi/account-create.openapi.js";
import { ApiChangeAccountRole } from "./openapi/account-role.openapi.js";
import { ApiChangeAccountStatus } from "./openapi/account-status.openapi.js";
import { ApiAcceptInvitation } from "./openapi/invitation-acceptance.openapi.js";
import { ApiCancelInvitation } from "./openapi/invitation-cancellation.openapi.js";
import { ApiIssueInvitation } from "./openapi/invitation-issue.openapi.js";
import { ApiRequestPasswordReset, ApiResetPassword } from "./openapi/password-reset.openapi.js";
import { ApiListUsers } from "./openapi/user-list.openapi.js";
import {
  accountCreateRequestSchema,
  accountCreateResponseSchema,
  type AccountCreateRequest,
} from "./schemas/account-create.schema.js";
import {
  accountRoleRequestSchema,
  type AccountRoleRequest,
} from "./schemas/account-role.schema.js";
import {
  accountStatusRequestSchema,
  type AccountStatusRequest,
} from "./schemas/account-status.schema.js";
import { passwordLinkSchema, type PasswordLinkRequest } from "./schemas/password-link.schema.js";
import {
  passwordResetRequestSchema,
  type PasswordResetRequest,
} from "./schemas/password-reset-request.schema.js";
import {
  userListQuerySchema,
  userListResponseSchema,
  type UserListRequest,
} from "./schemas/user-list.schema.js";
import { UserInvitationLimit } from "./user-invitation-limit.js";
import { UserPasswordResetLimit } from "./user-password-reset-limit.js";
import { UserService } from "./user.service.js";
import {
  ApiReadPropertySchemaGrant,
  ApiChangePropertySchemaGrant,
} from "./openapi/property-schema-grant.openapi.js";
import {
  propertySchemaGrantRequestSchema,
  propertySchemaGrantResponseSchema,
  type PropertySchemaGrantRequest,
} from "./schemas/property-schema-grant.schema.js";

@Controller("api/v1/admin/users")
@UseGuards(SessionGuard)
export class UserController {
  constructor(
    private readonly users: UserService,
    private readonly invitationLimit: UserInvitationLimit,
    private readonly passwordResetLimit: UserPasswordResetLimit,
  ) {}

  @Get(":userId/property-schema-grant")
  @ApiReadPropertySchemaGrant()
  @SerializeOptions({ schema: propertySchemaGrantResponseSchema })
  async readPropertySchemaGrant(
    @Param("userId", ParseUUIDPipe) userId: string,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.users.readPropertySchemaGrant({
      userId: userId.toLowerCase(),
      actorId: session.userId,
      actorSessionId: session.id,
    });
    switch (result.status) {
      case "found":
        return result.record;
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
    }
  }

  @Put(":userId/property-schema-grant")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JsonBodyGuard)
  @ApiChangePropertySchemaGrant()
  async changePropertySchemaGrant(
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body({ schema: propertySchemaGrantRequestSchema }) body: PropertySchemaGrantRequest,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.changePropertySchemaGrant({
      ...body,
      userId: userId.toLowerCase(),
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result) {
      case "changed":
      case "unchanged":
        return;
      case "invalid-input":
        throw new BadRequestException();
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
      case "stale-grant":
        throw new ConflictException();
    }
  }

  @Post()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiCreateAccount()
  @SerializeOptions({ schema: accountCreateResponseSchema })
  async createBackOfficeAccount(
    @Body({ schema: accountCreateRequestSchema }) body: AccountCreateRequest,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.createBackOfficeAccount({
      ...body,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "created":
        return { id: result.id };
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "duplicate-email":
      case "role-unavailable":
        throw new ConflictException();
    }
  }

  @Post("invitations/accept")
  @Public()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAcceptInvitation()
  async acceptInvitation(
    @Body({ schema: passwordLinkSchema }) body: PasswordLinkRequest,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.invitationLimit.run(body.token, () =>
      this.users.acceptInvitation({ ...body, correlationId }),
    );
    if (result === "invalid-invitation") throw new UnauthorizedException();
    if (result === "invalid-password") throw new BadRequestException();
  }

  @Post("password-reset/request")
  @Public()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiRequestPasswordReset()
  async requestPasswordReset(
    @Body({ schema: passwordResetRequestSchema }) body: PasswordResetRequest,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.passwordResetLimit.request(body.email, () =>
      this.users.requestPasswordReset({ email: body.email, correlationId }),
    );
    if (result === "delivery-unavailable") throw new ServiceUnavailableException();
  }

  @Post("password-reset/complete")
  @Public()
  @UseGuards(JsonBodyGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiResetPassword()
  async completePasswordReset(
    @Body({ schema: passwordLinkSchema }) body: PasswordLinkRequest,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.passwordResetLimit.redeem(body.token, () =>
      this.users.resetPassword({ ...body, correlationId }),
    );
    if (result === "invalid-link") throw new UnauthorizedException();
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

  @Delete(":userId/invitations/:invitationId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCancelInvitation()
  async cancelInvitation(
    @Param("userId", ParseUUIDPipe) userId: string,
    @Param("invitationId", ParseUUIDPipe) invitationId: string,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.cancelInvitation({
      userId: userId.toLowerCase(),
      invitationId: invitationId.toLowerCase(),
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result) {
      case "cancelled":
      case "unchanged":
        return;
      case "invalid-actor":
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-invited":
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

  @Patch(":userId/role")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JsonBodyGuard)
  @ApiChangeAccountRole()
  async changeAccountRole(
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body({ schema: accountRoleRequestSchema }) body: AccountRoleRequest,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.users.changeAccountRole({
      actorId: session.userId,
      actorSessionId: session.id,
      userId: userId.toLowerCase(),
      role: body.role,
      correlationId,
    });
    switch (result) {
      case "changed":
      case "unchanged":
        return;
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
      case "role-unavailable":
        throw new ConflictException();
    }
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
