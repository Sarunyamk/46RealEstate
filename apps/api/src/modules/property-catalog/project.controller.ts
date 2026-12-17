import {
  Body,
  Controller,
  Get,
  Post,
  Put,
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
import { ApiPropertyCatalogAccess } from "./openapi/property-catalog.openapi.js";
import {
  ApiCreateProject,
  ApiListProjects,
  ApiReadProject,
  ApiUpdateProject,
} from "./openapi/project.openapi.js";
import {
  projectParamsSchema,
  projectDetailSchema,
  projectUpdateSchema,
  type ProjectUpdate,
  type ProjectParams,
} from "./schemas/project-edit.schema.js";
import {
  projectInputSchema,
  projectListSchema,
  projectRecordSchema,
  type ProjectInput,
} from "./schemas/project.schema.js";
import { propertyQuerySchema } from "./schemas/property-catalog.schema.js";
import type { CatalogPage } from "./interfaces/property-catalog-repository.interface.js";

@ApiPropertyCatalogAccess()
@Controller("api/v1/admin/projects")
@UseGuards(SessionGuard)
export class ProjectController {
  constructor(private readonly catalog: PropertyCatalogService) {}

  @Get(":projectId")
  @ApiReadProject()
  @SerializeOptions({ schema: projectDetailSchema })
  async readProject(
    @Param({ schema: projectParamsSchema }) { projectId }: ProjectParams,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.readProject(
      { actorId: session.userId, actorSessionId: session.id },
      projectId,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.record;
  }

  @Put(":projectId")
  @UseGuards(JsonBodyGuard)
  @ApiUpdateProject()
  @SerializeOptions({ schema: projectDetailSchema })
  async updateProject(
    @Param({ schema: projectParamsSchema }) { projectId }: ProjectParams,
    @Body({ schema: projectUpdateSchema }) body: ProjectUpdate,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.updateProject({
      ...body,
      projectId,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "updated" && result.status !== "unchanged")
      throwCatalogHttpError(result.status);
    return result.record;
  }

  @Post()
  @UseGuards(JsonBodyGuard)
  @ApiCreateProject()
  @SerializeOptions({ schema: projectRecordSchema })
  async createProject(
    @Body({ schema: projectInputSchema }) body: ProjectInput,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.catalog.createProject({
      ...body,
      actorId: session.userId,
      actorSessionId: session.id,
      correlationId,
    });
    if (result.status !== "created") throwCatalogHttpError(result.status);
    return result.record;
  }

  @Get()
  @ApiListProjects()
  @SerializeOptions({ schema: projectListSchema })
  async listProjects(
    @Query({ schema: propertyQuerySchema }) query: CatalogPage,
    @CurrentSession() session: CurrentSessionData,
  ) {
    const result = await this.catalog.listProjects(
      { actorId: session.userId, actorSessionId: session.id },
      query,
    );
    if (result.status !== "ok") throwCatalogHttpError(result.status);
    return result.data;
  }
}
