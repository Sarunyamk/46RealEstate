import { Body, Controller, Get, Post, Query, SerializeOptions, UseGuards } from "@nestjs/common";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { JsonBodyGuard } from "#api/modules/auth/guards/json-body.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import { PropertyCatalogService } from "./property-catalog.service.js";
import { throwCatalogHttpError } from "./property-catalog.http-errors.js";
import { ApiPropertyCatalogAccess } from "./openapi/property-catalog.openapi.js";
import {
  ApiCreateBuilding,
  ApiListBuildings,
  ApiBuildingProjectChoices,
} from "./openapi/building.openapi.js";
import {
  buildingInputSchema,
  buildingRecordSchema,
  buildingListSchema,
  projectChoicesSchema,
  type BuildingInput,
} from "./schemas/building.schema.js";
import { propertyQuerySchema } from "./schemas/property-catalog.schema.js";
import type { CatalogPage } from "./interfaces/property-catalog-repository.interface.js";

@ApiPropertyCatalogAccess()
@Controller("api/v1/admin/buildings")
@UseGuards(SessionGuard)
export class BuildingController {
  constructor(private readonly catalog: PropertyCatalogService) {}
  @Post()
  @UseGuards(JsonBodyGuard)
  @ApiCreateBuilding()
  @SerializeOptions({ schema: buildingRecordSchema })
  async createBuilding(
    @Body({ schema: buildingInputSchema }) body: BuildingInput,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.createBuilding({
      ...body,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "created") throwCatalogHttpError(result.status);
    return result.record;
  }
  @Get("project-choices")
  @ApiBuildingProjectChoices()
  @SerializeOptions({ schema: projectChoicesSchema })
  async buildingProjectChoices(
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
  @Get()
  @ApiListBuildings()
  @SerializeOptions({ schema: buildingListSchema })
  async listBuildings(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.listBuildings(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }
}
