import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Patch,
  Param,
  ParseUUIDPipe,
  HttpCode,
  NotFoundException,
  Post,
  Query,
  SerializeOptions,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import type {
  PropertyTypeInput,
  PropertySchemaPage,
  PropertyTypeUpdate,
} from "./interfaces/property-schema-repository.interface.js";
import {
  ApiCreatePropertyType,
  ApiListPropertyTypes,
  ApiUpdatePropertyType,
  ApiArchivePropertyType,
} from "./openapi/property-type.openapi.js";
import { PropertySchemaService } from "./property-schema.service.js";
import {
  propertyTypeCreatedSchema,
  propertyTypeInputSchema,
  propertyTypeListSchema,
  propertyTypeQuerySchema,
  propertyTypeUpdateSchema,
} from "./schemas/property-type.schema.js";

@Controller("api/v1/admin/property-types")
@UseGuards(SessionGuard)
export class PropertySchemaController {
  constructor(private readonly schema: PropertySchemaService) {}

  @Post()
  @UseGuards(JsonBodyGuard)
  @ApiCreatePropertyType()
  @SerializeOptions({ schema: propertyTypeCreatedSchema })
  async createPropertyType(
    @Body({ schema: propertyTypeInputSchema }) body: PropertyTypeInput,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.createType({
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
      case "duplicate-key":
        throw new ConflictException();
    }
  }

  @Patch(":typeId")
  @UseGuards(JsonBodyGuard)
  @HttpCode(204)
  @ApiUpdatePropertyType()
  async updatePropertyType(
    @Param("typeId", ParseUUIDPipe) typeId: string,
    @Body({ schema: propertyTypeUpdateSchema }) changes: PropertyTypeUpdate,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.updateType({
      typeId: typeId.toLowerCase(),
      changes,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "updated":
      case "unchanged":
        return;
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
      case "archived":
        throw new ConflictException();
    }
  }

  @Post(":typeId/archive")
  @HttpCode(204)
  @ApiArchivePropertyType()
  async archivePropertyType(
    @Param("typeId", ParseUUIDPipe) typeId: string,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.archiveType({
      typeId: typeId.toLowerCase(),
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "archived":
      case "unchanged":
        return;
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
    }
  }

  @Get()
  @ApiListPropertyTypes()
  @SerializeOptions({ schema: propertyTypeListSchema })
  async listPropertyTypes(
    @Query({ schema: propertyTypeQuerySchema }) query: PropertySchemaPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.schema.listTypes(session.userId, query);
    if (!result) throw new ForbiddenException();
    return result;
  }
}
