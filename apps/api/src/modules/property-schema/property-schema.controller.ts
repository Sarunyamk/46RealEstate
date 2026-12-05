import {
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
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
  PropertyTypePage,
} from "./interfaces/property-schema-repository.interface.js";
import { ApiCreatePropertyType, ApiListPropertyTypes } from "./openapi/property-type.openapi.js";
import { PropertySchemaService } from "./property-schema.service.js";
import {
  propertyTypeCreatedSchema,
  propertyTypeInputSchema,
  propertyTypeListSchema,
  propertyTypeQuerySchema,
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

  @Get()
  @ApiListPropertyTypes()
  @SerializeOptions({ schema: propertyTypeListSchema })
  async listPropertyTypes(
    @Query({ schema: propertyTypeQuerySchema }) query: PropertyTypePage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.schema.listTypes(session.userId, query);
    if (!result) throw new ForbiddenException();
    return result;
  }
}
