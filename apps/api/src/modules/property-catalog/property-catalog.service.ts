import { Inject, Injectable } from "@nestjs/common";
import { UserService } from "#api/modules/user/user.service";
import type { CapabilityContext } from "#api/modules/user/interfaces/user-repository.interface";
import {
  PROPERTY_CATALOG_REPOSITORY,
  type PropertyCatalogRepositoryPort,
  type CatalogActor,
  type CatalogPage,
  type ProjectDetailRecord,
} from "./interfaces/property-catalog-repository.interface.js";
import {
  PROPERTY_CODE_GENERATOR,
  type PropertyCodeGeneratorPort,
} from "./interfaces/property-code-generator.interface.js";
import {
  PROPERTY_CATALOG_ROLES,
  PROPERTY_CATALOG_MAX_PAGE,
  CATALOG_CODE_ATTEMPTS,
} from "./property-catalog.constants.js";
import {
  propertyInputSchema,
  catalogPageSchema,
  catalogPageSizeSchema,
  type PropertyInput,
} from "./schemas/property-catalog.schema.js";
import { projectInputSchema, type ProjectInput } from "./schemas/project.schema.js";
import {
  PROJECT_CODE_GENERATOR,
  type ProjectCodeGeneratorPort,
} from "./interfaces/project-code-generator.interface.js";
import { buildingInputSchema, type BuildingInput } from "./schemas/building.schema.js";
import {
  BUILDING_CODE_GENERATOR,
  type BuildingCodeGeneratorPort,
} from "./interfaces/building-code-generator.interface.js";
import {
  propertyIdSchema,
  propertyUpdateSchema,
  type PropertyUpdate,
} from "./schemas/property-edit.schema.js";
import { decidePropertyEdit } from "./property-edit.policy.js";
import {
  projectIdSchema,
  projectUpdateSchema,
  type ProjectUpdate,
} from "./schemas/project-edit.schema.js";
import { decideProjectEdit } from "./project-edit.policy.js";
import { propertyArchiveSchema, type PropertyArchive } from "./schemas/property-archive.schema.js";
import { decidePropertyArchive } from "./property-archive.policy.js";
import {
  validateAttributeValue,
  attributeValueRulesAreValid,
  attributeValuesEquivalent,
} from "#api/modules/property-schema/schemas/attribute-value.schema";
import { propertyAttributesSchema } from "./schemas/property-attributes.schema.js";
import {
  propertyAttributeWriteSchema,
  type PropertyAttributeWrite,
} from "./schemas/property-attribute-write.schema.js";
import { decidePropertyAttributeWrite } from "./property-attribute-write.policy.js";
import {
  propertyTypeChangePreviewInputSchema,
  propertyTypeChangePreviewSchema,
  type PropertyTypeChangePreviewInput,
} from "./schemas/property-type-change.schema.js";
import { decidePropertyTypeChangePreview } from "./property-type-change.policy.js";

@Injectable()
export class PropertyCatalogService {
  constructor(
    private readonly users: UserService,
    @Inject(PROPERTY_CATALOG_REPOSITORY) private readonly repository: PropertyCatalogRepositoryPort,
    @Inject(PROPERTY_CODE_GENERATOR) private readonly codes: PropertyCodeGeneratorPort,
    @Inject(PROJECT_CODE_GENERATOR) private readonly projectCodes: ProjectCodeGeneratorPort,
    @Inject(BUILDING_CODE_GENERATOR) private readonly buildingCodes: BuildingCodeGeneratorPort,
  ) {}

  private authorizedRole(context: CapabilityContext) {
    const role = this.users.roleFromCapabilityContext(context);
    return role && PROPERTY_CATALOG_ROLES.some((allowed) => allowed === role) ? role : null;
  }
  async previewPropertyTypeChange(
    actor: CatalogActor,
    propertyId: string,
    input: PropertyTypeChangePreviewInput,
    page: CatalogPage,
  ) {
    const id = propertyIdSchema.safeParse(propertyId),
      parsed = propertyTypeChangePreviewInputSchema.safeParse(input);
    if (!id.success || !parsed.success || !this.validPage(page))
      return { status: "invalid-input" } as const;
    const result = await this.repository.previewPropertyTypeChange(
      actor,
      id.data,
      parsed.data,
      page,
      (context) => this.authorizedRole(context),
      (state) => decidePropertyTypeChangePreview(state, parsed.data.expectedPropertyVersion),
    );
    if (result.status !== "ok") return result;
    const response = propertyTypeChangePreviewSchema.safeParse({
      propertyId: result.propertyId,
      propertyCode: result.propertyCode,
      propertyVersion: result.propertyVersion,
      targetPropertyType: result.targetPropertyType,
      requiresConfirmation: result.totalItems > 0,
      confirmationKey: result.confirmationKey,
      items: result.records,
      ...this.pageEnvelope(page, result.totalItems),
    });
    return response.success
      ? { status: "ok" as const, data: response.data }
      : { status: "busy" as const };
  }
  async writePropertyAttributes({
    actorId,
    actorSessionId,
    propertyId,
    correlationId,
    ...body
  }: PropertyAttributeWrite & CatalogActor & { propertyId: string; correlationId: string }) {
    const parsed = propertyAttributeWriteSchema.safeParse(body),
      id = propertyIdSchema.safeParse(propertyId);
    if (!parsed.success || !id.success) return { status: "invalid-input" } as const;
    const result = await this.repository.writePropertyAttributes(
      { ...parsed.data, actorId, actorSessionId, propertyId: id.data, correlationId },
      (context) => this.authorizedRole(context),
      (state) =>
        decidePropertyAttributeWrite(
          state,
          parsed.data.expectedPropertyVersion,
          parsed.data.changes,
          {
            rulesAreValid: attributeValueRulesAreValid,
            validate: validateAttributeValue,
            equivalent: attributeValuesEquivalent,
          },
        ),
    );
    if (result.status !== "updated" && result.status !== "unchanged") return result;
    return {
      status: result.status,
      record: { ...result.record, updatedAt: result.record.updatedAt.toISOString() },
    } as const;
  }
  async readPropertyAttributes(actor: CatalogActor, propertyId: string, page: CatalogPage) {
    const id = propertyIdSchema.safeParse(propertyId);
    if (!id.success || !this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.readPropertyAttributes(actor, id.data, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    for (const item of result.records) {
      for (const version of [item.definitionVersion, item.newerVersion]) {
        if (
          version &&
          !attributeValueRulesAreValid({
            dataType: version.dataType,
            validation: version.validation,
            optionKeys: version.options.map((option) => option.key),
          })
        )
          return { status: "busy" } as const;
      }
      if (
        item.currentValue &&
        validateAttributeValue(
          {
            dataType: item.definitionVersion.dataType,
            validation: item.definitionVersion.validation,
            optionKeys: item.definitionVersion.options.map((option) => option.key),
          },
          item.currentValue.value,
        ).status !== "valid"
      )
        return { status: "busy" } as const;
    }
    const parsed = propertyAttributesSchema.safeParse({
      propertyId: result.propertyId,
      propertyCode: result.propertyCode,
      propertyVersion: result.propertyVersion,
      items: result.records,
      ...this.pageEnvelope(page, result.totalItems),
    });
    return parsed.success
      ? ({ status: "ok", data: parsed.data } as const)
      : ({ status: "busy" } as const);
  }
  async readProperty(actor: CatalogActor, propertyId: string) {
    const id = propertyIdSchema.safeParse(propertyId);
    if (!id.success) return { status: "invalid-input" } as const;
    const result = await this.repository.readProperty(actor, id.data, (context) =>
      this.authorizedRole(context),
    );
    return result.status === "ok"
      ? ({ status: "ok", record: this.toResponse(result.record) } as const)
      : result;
  }
  async archiveProperty({
    actorId,
    actorSessionId,
    propertyId,
    correlationId,
    ...body
  }: PropertyArchive & CatalogActor & { propertyId: string; correlationId: string }) {
    const parsed = propertyArchiveSchema.safeParse(body),
      id = propertyIdSchema.safeParse(propertyId);
    if (!parsed.success || !id.success) return { status: "invalid-input" } as const;
    return this.repository.archiveProperty(
      { ...parsed.data, actorId, actorSessionId, propertyId: id.data, correlationId },
      (context) => this.authorizedRole(context),
      (current) => decidePropertyArchive(current, parsed.data.expectedVersion),
    );
  }
  async updateProperty({
    actorId,
    actorSessionId,
    propertyId,
    correlationId,
    ...body
  }: PropertyUpdate & CatalogActor & { propertyId: string; correlationId: string }) {
    const parsed = propertyUpdateSchema.safeParse(body),
      id = propertyIdSchema.safeParse(propertyId);
    if (!parsed.success || !id.success) return { status: "invalid-input" } as const;
    const result = await this.repository.updateProperty(
      { ...parsed.data, actorId, actorSessionId, propertyId: id.data, correlationId },
      (context) => this.authorizedRole(context),
      (current) => decidePropertyEdit(current, parsed.data),
      (reference) => reference.archivedAt === null,
    );
    if (result.status === "updated" || result.status === "unchanged")
      return { status: result.status, record: this.toResponse(result.record) } as const;
    return result;
  }
  async createBuilding({
    actorId,
    actorSessionId,
    correlationId,
    ...fields
  }: BuildingInput & CatalogActor & { correlationId: string }) {
    const parsed = buildingInputSchema.safeParse(fields);
    if (!parsed.success) return { status: "invalid-input" } as const;
    const result = await this.createWithCode(
      () => this.buildingCodes.next(),
      (buildingCode) =>
        this.repository.createBuilding(
          { ...parsed.data, actorId, actorSessionId, correlationId, buildingCode },
          (context) => this.authorizedRole(context),
          (project) => project.archivedAt === null,
        ),
    );
    if (result.status === "created")
      return { status: "created", record: this.toResponse(result.record) } as const;
    return result;
  }
  async listBuildings(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.listBuildings(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: {
        ...this.pageEnvelope(page, result.totalItems),
        items: result.records.map((row) => this.toResponse(row)),
      },
    } as const;
  }
  async projectChoices(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.projectChoices(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: { ...this.pageEnvelope(page, result.totalItems), items: result.records },
    } as const;
  }
  async buildingChoices(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.buildingChoices(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: { ...this.pageEnvelope(page, result.totalItems), items: result.records },
    } as const;
  }
  async readProject(actor: CatalogActor, projectId: string) {
    const id = projectIdSchema.safeParse(projectId);
    if (!id.success) return { status: "invalid-input" } as const;
    const result = await this.repository.readProject(actor, id.data, (context) =>
      this.authorizedRole(context),
    );
    return result.status === "ok"
      ? ({ status: "ok", record: this.projectDetailResponse(result.record) } as const)
      : result;
  }
  async updateProject({
    actorId,
    actorSessionId,
    projectId,
    correlationId,
    ...body
  }: ProjectUpdate & CatalogActor & { projectId: string; correlationId: string }) {
    const parsed = projectUpdateSchema.safeParse(body),
      id = projectIdSchema.safeParse(projectId);
    if (!parsed.success || !id.success) return { status: "invalid-input" } as const;
    const result = await this.repository.updateProject(
      { ...parsed.data, actorId, actorSessionId, projectId: id.data, correlationId },
      (context) => this.authorizedRole(context),
      (current) => decideProjectEdit(current, parsed.data.expectedVersion, parsed.data.snapshot),
    );
    return result.status === "updated" || result.status === "unchanged"
      ? ({ status: result.status, record: this.projectDetailResponse(result.record) } as const)
      : result;
  }
  private projectDetailResponse(record: ProjectDetailRecord) {
    return { ...this.toResponse(record), archivedAt: record.archivedAt?.toISOString() ?? null };
  }

  async createProject({
    actorId,
    actorSessionId,
    correlationId,
    ...fields
  }: ProjectInput & CatalogActor & { correlationId: string }) {
    const parsed = projectInputSchema.safeParse(fields);
    if (!parsed.success) return { status: "invalid-input" } as const;
    const result = await this.createWithCode(
      () => this.projectCodes.next(),
      (projectCode) =>
        this.repository.createProject(
          { ...parsed.data, actorId, actorSessionId, correlationId, projectCode },
          (context) => this.authorizedRole(context),
        ),
    );
    if (result.status === "created")
      return {
        status: "created",
        record: this.toResponse(result.record),
      } as const;
    return result;
  }
  async listProjects(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.listProjects(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: {
        ...this.pageEnvelope(page, result.totalItems),
        items: result.records.map((row) => this.toResponse(row)),
      },
    } as const;
  }
  async createProperty({
    actorId,
    actorSessionId,
    correlationId,
    ...fields
  }: PropertyInput & CatalogActor & { correlationId: string }) {
    const parsed = propertyInputSchema.safeParse(fields);
    if (!parsed.success) return { status: "invalid-input" } as const;
    const result = await this.createWithCode(
      () => this.codes.next(),
      (propertyCode) =>
        this.repository.create(
          { ...parsed.data, actorId, actorSessionId, correlationId, propertyCode },
          (context) => this.authorizedRole(context),
          (reference) => reference.archivedAt === null,
        ),
    );
    if (result.status === "created")
      return { status: "created", record: this.toResponse(result.record) } as const;
    return result;
  }
  private async createWithCode<T extends { status: string }>(
    next: () => string,
    create: (code: string) => Promise<T>,
  ) {
    for (let attempt = 0; attempt < CATALOG_CODE_ATTEMPTS; attempt++) {
      const result = await create(next());
      if (result.status !== "duplicate-code") return result;
    }
    return { status: "code-unavailable" } as const;
  }
  async listProperties(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.list(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: {
        ...this.pageEnvelope(page, result.totalItems),
        items: result.records.map((row) => this.toResponse(row)),
      },
    } as const;
  }
  async typeChoices(actor: CatalogActor, page: CatalogPage) {
    if (!this.validPage(page)) return { status: "invalid-input" } as const;
    const result = await this.repository.typeChoices(actor, page, (context) =>
      this.authorizedRole(context),
    );
    if (result.status !== "ok") return result;
    return {
      status: "ok",
      data: { ...this.pageEnvelope(page, result.totalItems), items: result.records },
    } as const;
  }
  private validPage(page: CatalogPage) {
    return (
      catalogPageSchema.safeParse(page.page).success &&
      catalogPageSizeSchema.safeParse(page.pageSize).success
    );
  }
  private pageEnvelope(page: CatalogPage, totalItems: number) {
    return {
      ...page,
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / page.pageSize), PROPERTY_CATALOG_MAX_PAGE),
    };
  }
  private toResponse<T extends { createdAt: Date; updatedAt: Date }>({
    createdAt,
    updatedAt,
    ...record
  }: T) {
    return { ...record, createdAt: createdAt.toISOString(), updatedAt: updatedAt.toISOString() };
  }
}
