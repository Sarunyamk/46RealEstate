import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Patch,
  Param,
  Query,
  SerializeOptions,
  UseGuards,
} from "@nestjs/common";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import { PropertyCatalogService } from "./property-catalog.service.js";
import { throwCatalogHttpError } from "./property-catalog.http-errors.js";
import {
  ApiPropertyCatalogAccess,
  ApiCreateProperty,
  ApiListProperties,
  ApiPropertyTypeChoices,
  ApiPropertyProjectChoices,
  ApiPropertyBuildingChoices,
} from "./openapi/property-catalog.openapi.js";
import {
  propertyInputSchema,
  propertyListSchema,
  propertyRecordSchema,
  propertyQuerySchema,
  propertyTypeChoicesSchema,
  propertyProjectChoicesSchema,
  propertyBuildingChoicesSchema,
  type PropertyInput,
} from "./schemas/property-catalog.schema.js";
import type { CatalogPage } from "./interfaces/property-catalog-repository.interface.js";
import {
  propertyParamsSchema,
  propertyUpdateSchema,
  propertyDetailSchema,
  type PropertyUpdate,
} from "./schemas/property-edit.schema.js";
import {
  ApiReadProperty,
  ApiUpdateProperty,
  ApiArchiveProperty,
} from "./openapi/property-edit.openapi.js";
import { propertyArchiveSchema, type PropertyArchive } from "./schemas/property-archive.schema.js";
import {
  ApiReadPropertyAttributes,
  ApiWritePropertyAttributes,
} from "./openapi/property-attributes.openapi.js";
import { propertyAttributesSchema } from "./schemas/property-attributes.schema.js";
import {
  propertyAttributeWriteSchema,
  propertyAttributeWriteQuerySchema,
  propertyAttributeWrittenSchema,
  type PropertyAttributeWrite,
} from "./schemas/property-attribute-write.schema.js";
import {
  propertyTypeChangePreviewInputSchema,
  propertyTypeChangePreviewSchema,
  type PropertyTypeChangePreviewInput,
} from "./schemas/property-type-change.schema.js";
import { ApiPreviewPropertyTypeChange } from "./openapi/property-type-change.openapi.js";

@ApiPropertyCatalogAccess()
@Controller("api/v1/admin/properties")
@UseGuards(SessionGuard)
export class PropertyCatalogController {
  constructor(private readonly catalog: PropertyCatalogService) {}

  @Post(":propertyId/type-change-preview")
  @HttpCode(HttpStatus.OK)
  @UseGuards(JsonBodyGuard)
  @ApiPreviewPropertyTypeChange()
  @SerializeOptions({ schema: propertyTypeChangePreviewSchema })
  async previewPropertyTypeChange(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @Body({ schema: propertyTypeChangePreviewInputSchema }) body: PropertyTypeChangePreviewInput,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.previewPropertyTypeChange(
      { actorId: session.userId, actorSessionId: session.id },
      params.propertyId,
      body,
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Patch(":propertyId/attributes")
  @UseGuards(JsonBodyGuard)
  @ApiWritePropertyAttributes()
  @SerializeOptions({ schema: propertyAttributeWrittenSchema })
  async writePropertyAttributes(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @Query({ schema: propertyAttributeWriteQuerySchema }) _query: Record<string, never>,
    @Body({ schema: propertyAttributeWriteSchema }) body: PropertyAttributeWrite,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.writePropertyAttributes({
      ...body,
      propertyId: params.propertyId,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "updated" && result.status !== "unchanged")
      throwCatalogHttpError(result.status);
    return result.record;
  }

  @Get(":propertyId/attributes")
  @ApiReadPropertyAttributes()
  @SerializeOptions({ schema: propertyAttributesSchema })
  async readPropertyAttributes(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.readPropertyAttributes(
      {
        actorId: session.userId,
        actorSessionId: session.id,
      },
      params.propertyId,
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Post(":propertyId/archive")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JsonBodyGuard)
  @ApiArchiveProperty()
  async archiveProperty(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @Body({ schema: propertyArchiveSchema }) body: PropertyArchive,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.archiveProperty({
      ...body,
      propertyId: params.propertyId,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "archived" && result.status !== "unchanged")
      throwCatalogHttpError(result.status);
  }

  @Post()
  @UseGuards(JsonBodyGuard)
  @ApiCreateProperty()
  @SerializeOptions({ schema: propertyRecordSchema })
  async createProperty(
    @Body({ schema: propertyInputSchema }) body: PropertyInput,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.createProperty({
      ...body,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "created") throwCatalogHttpError(result.status);
    return result.record;
  }

  @Get("property-type-choices")
  @ApiPropertyTypeChoices()
  @SerializeOptions({ schema: propertyTypeChoicesSchema })
  async propertyTypeChoices(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.typeChoices(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Get("project-choices")
  @ApiPropertyProjectChoices()
  @SerializeOptions({ schema: propertyProjectChoicesSchema })
  async propertyProjectChoices(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.projectChoices(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Get("building-choices")
  @ApiPropertyBuildingChoices()
  @SerializeOptions({ schema: propertyBuildingChoicesSchema })
  async propertyBuildingChoices(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.buildingChoices(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Get()
  @ApiListProperties()
  @SerializeOptions({ schema: propertyListSchema })
  async listProperties(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.listProperties(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }

  @Get(":propertyId")
  @ApiReadProperty()
  @SerializeOptions({ schema: propertyDetailSchema })
  async readProperty(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.readProperty(
      { actorId: session.userId, actorSessionId: session.id },
      params.propertyId,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.record;
  }

  @Put(":propertyId")
  @UseGuards(JsonBodyGuard)
  @ApiUpdateProperty()
  @SerializeOptions({ schema: propertyDetailSchema })
  async updateProperty(
    @Param({ schema: propertyParamsSchema }) params: { propertyId: string },
    @Body({ schema: propertyUpdateSchema }) body: PropertyUpdate,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.updateProperty({
      ...body,
      propertyId: params.propertyId,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "updated" && result.status !== "unchanged")
      throwCatalogHttpError(result.status);
    return result.record;
  }
}
