import {
  Body,
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Put,
  Param,
  ParseUUIDPipe,
  NotFoundException,
  Query,
  SerializeOptions,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import type { PropertySchemaPage } from "./interfaces/property-schema-repository.interface.js";
import { PropertySchemaService } from "./property-schema.service.js";
import {
  attributeDefinitionInputSchema,
  attributeDefinitionCreatedSchema,
  attributeDefinitionListSchema,
  type AttributeDefinitionInput,
  attributeDefinitionUpdateSchema,
  attributeDefinitionUpdatedSchema,
  type AttributeDefinitionUpdate,
} from "./schemas/attribute-definition.schema.js";
import { schemaQuerySchema } from "./schemas/property-schema-fields.schema.js";
import {
  ApiCreateAttributeDefinition,
  ApiListAttributeDefinitions,
  ApiUpdateAttributeDefinition,
  ApiDeprecateAttributeDefinition,
} from "./openapi/attribute-definition.openapi.js";
import {
  attributeDefinitionDeprecationSchema,
  type AttributeDefinitionDeprecation,
} from "./schemas/attribute-definition-lifecycle.schema.js";

@Controller("api/v1/admin/attribute-definitions")
@UseGuards(SessionGuard)
export class AttributeDefinitionController {
  constructor(private readonly schema: PropertySchemaService) {}

  @Post(":definitionId/deprecate")
  @HttpCode(204)
  @UseGuards(JsonBodyGuard)
  @ApiDeprecateAttributeDefinition()
  async deprecateAttributeDefinition(
    @Param("definitionId", ParseUUIDPipe) definitionId: string,
    @Body({ schema: attributeDefinitionDeprecationSchema }) body: AttributeDefinitionDeprecation,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.deprecateAttribute({
      definitionId: definitionId.toLowerCase(),
      expectedVersion: body.expectedVersion,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "deprecated":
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
      case "stale-version":
        throw new ConflictException();
    }
  }

  @Put(":definitionId")
  @UseGuards(JsonBodyGuard)
  @ApiUpdateAttributeDefinition()
  @SerializeOptions({ schema: attributeDefinitionUpdatedSchema })
  async updateAttributeDefinition(
    @Param("definitionId", ParseUUIDPipe) definitionId: string,
    @Body({ schema: attributeDefinitionUpdateSchema }) update: AttributeDefinitionUpdate,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.updateAttribute({
      definitionId: definitionId.toLowerCase(),
      update,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "updated":
      case "unchanged":
        return { id: result.id, versionId: result.versionId, version: result.version };
      case "invalid-input":
      case "invalid-types":
        throw new BadRequestException();
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "not-found":
        throw new NotFoundException();
      case "deprecated":
      case "stale-version":
        throw new ConflictException();
    }
  }

  @Post()
  @UseGuards(JsonBodyGuard)
  @ApiCreateAttributeDefinition()
  @SerializeOptions({ schema: attributeDefinitionCreatedSchema })
  async createAttributeDefinition(
    @Body({ schema: attributeDefinitionInputSchema }) body: AttributeDefinitionInput,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.schema.createAttribute({
      ...body,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    switch (result.status) {
      case "created":
        return { id: result.id, versionId: result.versionId, version: result.version };
      case "invalid-input":
      case "invalid-types":
        throw new BadRequestException();
      case "invalid-session":
        throw new UnauthorizedException();
      case "forbidden":
        throw new ForbiddenException();
      case "duplicate-key":
        throw new ConflictException();
    }
  }

  @Get()
  @ApiListAttributeDefinitions()
  @SerializeOptions({ schema: attributeDefinitionListSchema })
  async listAttributeDefinitions(
    @Query({ schema: schemaQuerySchema }) query: PropertySchemaPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.schema.listAttributes(session.userId, query);
    if (!result) throw new ForbiddenException();
    return result;
  }
}
