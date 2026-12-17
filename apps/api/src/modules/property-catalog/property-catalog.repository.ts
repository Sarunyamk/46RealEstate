import { Injectable } from "@nestjs/common";
import { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type {
  CatalogActor,
  CatalogPage,
  CatalogAuthorization,
  PropertyCatalogRepositoryPort,
} from "./interfaces/property-catalog-repository.interface.js";
import {
  PROPERTY_CATALOG_MANAGE_CAPABILITY,
  PROPERTY_CREATED_ACTION,
  PROJECT_CREATED_ACTION,
  PROJECT_UPDATED_ACTION,
  BUILDING_CREATED_ACTION,
  PROPERTY_UPDATED_ACTION,
  PROPERTY_ARCHIVED_ACTION,
  PROPERTY_ATTRIBUTES_UPDATED_ACTION,
} from "./property-catalog.constants.js";
import {
  propertySelect,
  catalogTypeSelect,
  toPropertyRecord,
  buildingContextSelect,
  propertyContextSelect,
  propertyDetailSelect,
  toPropertyDetailRecord,
  toPropertySnapshot,
} from "./persistence/property.projection.js";
import {
  projectSelect,
  projectDetailSelect,
  toProjectDetailRecord,
  toProjectRecord,
  projectChoiceSelect,
  projectReferenceSelect,
} from "./persistence/project.projection.js";
import { buildingSelect, toBuildingRecord } from "./persistence/building.projection.js";
import type { PropertyInput } from "./schemas/property-catalog.schema.js";
import {
  eligiblePropertyAttributes,
  attributeReadSelect,
  attributeSavedValueSelect,
  toPropertyAttributeItem,
} from "./persistence/property-attribute.projection.js";
import {
  attributeWriteDefinitionSelect,
  attributeWriteCurrentSelect,
  toAttributeWriteState,
} from "./persistence/property-attribute-write.projection.js";
import {
  readPropertyTypeChangeImpact,
  readPropertyTypeChangeImpactSnapshot,
  typeChangeTargetSelect,
} from "./persistence/property-type-change.projection.js";

@Injectable()
export class PropertyCatalogRepository implements PropertyCatalogRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async previewPropertyTypeChange(
    actor: CatalogActor,
    propertyId: string,
    input: Parameters<PropertyCatalogRepositoryPort["previewPropertyTypeChange"]>[2],
    page: CatalogPage,
    authorize: CatalogAuthorization,
    decide: Parameters<PropertyCatalogRepositoryPort["previewPropertyTypeChange"]>[5],
  ): ReturnType<PropertyCatalogRepositoryPort["previewPropertyTypeChange"]> {
    const result = await this.readAuthorized(actor, authorize, async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: propertyId, archivedAt: null },
        select: { id: true, propertyCode: true, version: true, propertyTypeId: true },
      });
      if (!property) return { preview: { status: "missing-property" } as const };
      const target = await tx.propertyType.findUnique({
        where: { id: input.targetPropertyTypeId },
        select: typeChangeTargetSelect,
      });
      const decision = decide({
        propertyVersion: property.version,
        currentPropertyTypeId: property.propertyTypeId,
        target: target ? { id: target.id, archived: target.archivedAt !== null } : null,
      });
      if (decision.status !== "ready") return { preview: decision };
      const selected = target!;
      return {
        preview: {
          status: "ok" as const,
          propertyId: property.id,
          propertyCode: property.propertyCode,
          propertyVersion: property.version,
          targetPropertyType: {
            id: selected.id,
            nameTh: selected.nameTh,
            nameEn: selected.nameEn,
            archived: selected.archivedAt !== null,
          },
          ...(await readPropertyTypeChangeImpact(tx, property, selected, page)),
        },
      };
    });
    return result.status === "ok" ? result.preview : result;
  }

  writePropertyAttributes(
    input: Parameters<PropertyCatalogRepositoryPort["writePropertyAttributes"]>[0],
    authorize: CatalogAuthorization,
    decide: Parameters<PropertyCatalogRepositoryPort["writePropertyAttributes"]>[2],
  ): ReturnType<PropertyCatalogRepositoryPort["writePropertyAttributes"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        await tx.$queryRaw`SELECT id FROM properties WHERE id=${input.propertyId}::uuid FOR UPDATE`;
        const property = await tx.property.findUnique({
          where: { id: input.propertyId },
          select: {
            id: true,
            propertyCode: true,
            propertyTypeId: true,
            version: true,
            archivedAt: true,
            updatedAt: true,
          },
        });
        if (!property) return { status: "missing-property" };
        // Deterministic root locks serialize metadata revisions and deprecation.
        const ids = input.changes.map((change) => change.definitionId).sort();
        await tx.$queryRaw(Prisma.sql`SELECT id FROM attribute_definitions
        WHERE id IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR SHARE`);
        const definitions = await tx.attributeDefinition.findMany({
          where: { id: { in: ids } },
          select: attributeWriteDefinitionSelect,
        });
        const current = await tx.propertyAttributeValue.findMany({
          where: { propertyId: property.id, definitionId: { in: ids }, retiredAt: null },
          select: attributeWriteCurrentSelect,
        });
        const byDefinition = new Map(current.map((row) => [row.definitionId, row]));
        const decision = decide({
          version: property.version,
          archived: property.archivedAt !== null,
          propertyTypeId: property.propertyTypeId,
          fields: definitions.map((definition) =>
            toAttributeWriteState(definition, byDefinition.get(definition.id)),
          ),
        });
        if (decision.status === "unchanged")
          return {
            status: "unchanged",
            record: {
              propertyId: property.id,
              propertyVersion: property.version,
              updatedAt: property.updatedAt,
              changed: false,
            },
          };
        if (decision.status !== "apply") return decision;
        const now = new Date();
        const updated = await tx.property.updateMany({
          where: { id: property.id, version: input.expectedPropertyVersion, archivedAt: null },
          data: { version: { increment: 1 }, updatedAt: now },
        });
        if (updated.count !== 1) return { status: "stale-property" };
        const retireIds = decision.changes.flatMap((change) =>
          change.retireId ? [change.retireId] : [],
        );
        if (retireIds.length) {
          const retired = await tx.propertyAttributeValue.updateMany({
            where: { id: { in: retireIds }, propertyId: property.id, retiredAt: null },
            data: { retiredAt: now, updatedAt: now },
          });
          if (retired.count !== retireIds.length)
            throw new Error("Locked attribute retirement did not match its plan");
        }
        const values = decision.changes.flatMap((change) =>
          change.operation !== "clear"
            ? [
                {
                  propertyId: property.id,
                  definitionId: change.definitionId,
                  definitionVersionId: change.definitionVersionId,
                  value: change.value,
                  createdById: input.actorId,
                  createdAt: now,
                  updatedAt: now,
                },
              ]
            : [],
        );
        if (values.length) await tx.propertyAttributeValue.createMany({ data: values });
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROPERTY_ATTRIBUTES_UPDATED_ACTION,
            targetType: "Property",
            targetId: property.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: {
              propertyCode: property.propertyCode,
              fromVersion: property.version,
              toVersion: property.version + 1,
              changes: decision.changes.map((change) => ({
                operation: change.operation,
                definitionId: change.definitionId,
                fromVersionId: byDefinition.get(change.definitionId)?.definitionVersion.id ?? null,
                toVersionId: change.operation !== "clear" ? change.definitionVersionId : null,
              })),
            },
          },
        });
        return {
          status: "updated",
          record: {
            propertyId: property.id,
            propertyVersion: property.version + 1,
            updatedAt: now,
            changed: true,
          },
        };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  async readPropertyAttributes(
    actor: CatalogActor,
    propertyId: string,
    page: CatalogPage,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["readPropertyAttributes"]> {
    const result = await this.readAuthorized(actor, authorize, async (tx) => {
      const property = await tx.property.findUnique({
        where: { id: propertyId, archivedAt: null },
        select: { id: true, propertyCode: true, version: true, propertyTypeId: true },
      });
      if (!property) return { property: null };
      const eligible = eligiblePropertyAttributes(propertyId, property.propertyTypeId);
      const [count] = await tx.$queryRaw<{ count: number }[]>(
        Prisma.sql`${eligible} SELECT count(*)::int AS count FROM eligible`,
      );
      const selected = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`${eligible}
        SELECT e.id FROM eligible e JOIN attribute_definition_versions v ON v.id=e.version_id
        ORDER BY v.sort_order,e.key,e.id LIMIT ${page.pageSize} OFFSET ${(page.page - 1) * page.pageSize}`);
      const ids = selected.map((row) => row.id);
      const definitions = await tx.attributeDefinition.findMany({
        where: { id: { in: ids } },
        select: attributeReadSelect,
      });
      const values = await tx.propertyAttributeValue.findMany({
        where: { propertyId, definitionId: { in: ids }, retiredAt: null },
        select: attributeSavedValueSelect,
      });
      const byDefinition = new Map(definitions.map((row) => [row.id, row]));
      const byValue = new Map(values.map((row) => [row.definitionId, row]));
      return {
        property,
        totalItems: count!.count,
        records: ids.map((id) =>
          toPropertyAttributeItem(byDefinition.get(id)!, byValue.get(id), property.propertyTypeId),
        ),
      };
    });
    if (result.status !== "ok") return result;
    if (!result.property) return { status: "missing-property" };
    return {
      status: "ok",
      propertyId: result.property.id,
      propertyCode: result.property.propertyCode,
      propertyVersion: result.property.version,
      records: result.records!,
      totalItems: result.totalItems!,
    };
  }

  archiveProperty(
    input: Parameters<PropertyCatalogRepositoryPort["archiveProperty"]>[0],
    authorize: CatalogAuthorization,
    decide: Parameters<PropertyCatalogRepositoryPort["archiveProperty"]>[2],
  ): ReturnType<PropertyCatalogRepositoryPort["archiveProperty"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        await tx.$queryRaw`SELECT id FROM properties WHERE id=${input.propertyId}::uuid FOR UPDATE`;
        const current = await tx.property.findUnique({
          where: { id: input.propertyId },
          select: { id: true, propertyCode: true, archivedAt: true, version: true },
        });
        if (!current) return { status: "missing-property" };
        const decision = decide({
          version: current.version,
          archived: current.archivedAt !== null,
        });
        if (decision.status !== "archive") return decision;
        const now = new Date();
        const changed = await tx.property.updateMany({
          where: { id: current.id, archivedAt: null, version: input.expectedVersion },
          data: { archivedAt: now, updatedAt: now, version: { increment: 1 } },
        });
        if (changed.count !== 1) return { status: "stale-property" };
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROPERTY_ARCHIVED_ACTION,
            targetType: "Property",
            targetId: current.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: {
              propertyCode: current.propertyCode,
              before: { version: current.version, archivedAt: null },
              after: { version: current.version + 1, archivedAt: now.toISOString() },
            },
          },
        });
        return { status: "archived" };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  async readProperty(
    actor: CatalogActor,
    propertyId: string,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["readProperty"]> {
    const result = await this.readAuthorized(actor, authorize, async (tx) => {
      const row = await tx.property.findUnique({
        where: { id: propertyId, archivedAt: null },
        select: propertyDetailSelect,
      });
      return { record: row ? toPropertyDetailRecord(row) : null };
    });
    if (result.status !== "ok") return result;
    return result.record ? { status: "ok", record: result.record } : { status: "missing-property" };
  }

  updateProperty(
    input: Parameters<PropertyCatalogRepositoryPort["updateProperty"]>[0],
    authorize: CatalogAuthorization,
    decide: Parameters<PropertyCatalogRepositoryPort["updateProperty"]>[2],
    acceptsReference: Parameters<PropertyCatalogRepositoryPort["updateProperty"]>[3],
  ): ReturnType<PropertyCatalogRepositoryPort["updateProperty"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        // One Property write lock precedes the same Type -> Building -> Project locks as intake.
        await tx.$queryRaw`SELECT id FROM properties WHERE id=${input.propertyId}::uuid FOR UPDATE`;
        const current = await tx.property.findUnique({
          where: { id: input.propertyId },
          select: propertyDetailSelect,
        });
        if (!current) return { status: "missing-property" };
        const before = toPropertySnapshot(current);
        // Target metadata stays stable until commit; value writers serialize on the Property.
        await tx.$queryRaw`SELECT id FROM property_types WHERE id=${input.snapshot.propertyTypeId}::uuid FOR SHARE`;
        const targetType = await tx.propertyType.findUnique({
          where: { id: input.snapshot.propertyTypeId },
          select: typeChangeTargetSelect,
        });
        const retirement =
          targetType && before.propertyTypeId !== targetType.id
            ? await readPropertyTypeChangeImpactSnapshot(tx, current, targetType)
            : { totalItems: 0, valueIds: [], confirmationKey: null };
        const decision = decide({
          snapshot: before,
          version: current.version,
          archived: current.archivedAt !== null,
          targetPropertyTypeExists: targetType !== null,
          attributeRetirementConfirmationKey: retirement.confirmationKey,
        });
        if (decision.status === "unchanged")
          return { status: "unchanged", record: toPropertyDetailRecord(current) };
        if (decision.status !== "apply") return decision;
        const references = await this.resolvePropertyReferences(
          tx,
          decision.snapshot,
          acceptsReference,
          { type: decision.checkType, context: decision.checkContext },
        );
        if (references.status !== "ok") return references;
        const now = new Date();
        if (retirement.valueIds.length) {
          const retired = await tx.propertyAttributeValue.updateMany({
            where: { id: { in: retirement.valueIds }, propertyId: current.id, retiredAt: null },
            data: { retiredAt: now, updatedAt: now },
          });
          if (retired.count !== retirement.valueIds.length)
            throw new Error("Locked type-change retirement did not match its plan");
        }
        const changed = await tx.property.updateMany({
          where: { id: input.propertyId, version: input.expectedVersion, archivedAt: null },
          data: { ...decision.snapshot, version: { increment: 1 }, updatedAt: now },
        });
        if (changed.count !== 1)
          throw new Error("Locked Property update did not match its version");
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROPERTY_UPDATED_ACTION,
            targetType: "Property",
            targetId: current.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: {
              propertyCode: current.propertyCode,
              fromVersion: current.version,
              toVersion: current.version + 1,
              changedFields: decision.changedFields,
              ...(retirement.valueIds.length
                ? {
                    attributeRetirement: {
                      confirmationKey: retirement.confirmationKey,
                      count: retirement.totalItems,
                      valueIds: retirement.valueIds,
                    },
                  }
                : {}),
              before: {
                propertyTypeId: before.propertyTypeId,
                directProjectId: before.directProjectId,
                buildingId: before.buildingId,
              },
              after: {
                propertyTypeId: input.snapshot.propertyTypeId,
                directProjectId: input.snapshot.directProjectId,
                buildingId: input.snapshot.buildingId,
              },
            },
          },
        });
        const row = await tx.property.findUniqueOrThrow({
          where: { id: current.id },
          select: propertyDetailSelect,
        });
        return { status: "updated", record: toPropertyDetailRecord(row) };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  createBuilding(
    input: Parameters<PropertyCatalogRepositoryPort["createBuilding"]>[0],
    authorize: CatalogAuthorization,
    acceptsProject: Parameters<PropertyCatalogRepositoryPort["createBuilding"]>[2],
  ): ReturnType<PropertyCatalogRepositoryPort["createBuilding"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        let project = null;
        if (input.projectId) {
          await tx.$queryRaw`SELECT id FROM projects WHERE id=${input.projectId}::uuid FOR SHARE`;
          project = await tx.project.findUnique({
            where: { id: input.projectId },
            select: projectReferenceSelect,
          });
          if (!project) return { status: "missing-project" };
          if (!acceptsProject(project)) return { status: "archived-project" };
        }
        const now = new Date();
        const [created] = await tx.building.createManyAndReturn({
          data: {
            buildingCode: input.buildingCode,
            nameTh: input.nameTh,
            nameEn: input.nameEn,
            projectId: project?.id ?? null,
            createdById: input.actorId,
            createdAt: now,
            updatedAt: now,
          },
          select: buildingSelect,
          skipDuplicates: true,
        });
        if (!created) return { status: "duplicate-code" };
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: BUILDING_CREATED_ACTION,
            targetType: "Building",
            targetId: created.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: { buildingCode: created.buildingCode, projectId: project?.id ?? null },
          },
        });
        return { status: "created", record: toBuildingRecord(created, project, actor.displayName) };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }
  listBuildings(
    actor: CatalogActor,
    { page, pageSize }: CatalogPage,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["listBuildings"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = { archivedAt: null };
      const rows = await tx.building.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          ...buildingSelect,
          project: { select: projectReferenceSelect },
          createdBy: { select: { displayName: true } },
        },
      });
      return {
        records: rows.map(({ project, createdBy, ...row }) =>
          toBuildingRecord(row, project, createdBy.displayName),
        ),
        totalItems: await tx.building.count({ where }),
      };
    });
  }
  projectChoices(
    actor: CatalogActor,
    { page, pageSize }: CatalogPage,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["projectChoices"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = { archivedAt: null };
      return {
        records: await tx.project.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: projectChoiceSelect,
        }),
        totalItems: await tx.project.count({ where }),
      };
    });
  }

  async readProject(
    actor: CatalogActor,
    projectId: string,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["readProject"]> {
    const result = await this.readAuthorized(actor, authorize, async (tx) => {
      const found = await tx.project.findUnique({
        where: { id: projectId },
        select: { ...projectDetailSelect, createdBy: { select: { displayName: true } } },
      });
      if (!found) return { record: null };
      const { createdBy, ...row } = found;
      return { record: toProjectDetailRecord(row, createdBy.displayName) };
    });
    if (result.status !== "ok") return result;
    return result.record ? { status: "ok", record: result.record } : { status: "missing-project" };
  }

  updateProject(
    input: Parameters<PropertyCatalogRepositoryPort["updateProject"]>[0],
    authorize: CatalogAuthorization,
    decide: Parameters<PropertyCatalogRepositoryPort["updateProject"]>[2],
  ): ReturnType<PropertyCatalogRepositoryPort["updateProject"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        await tx.$queryRaw`SELECT id FROM projects WHERE id=${input.projectId}::uuid FOR UPDATE`;
        const found = await tx.project.findUnique({
          where: { id: input.projectId },
          select: { ...projectDetailSelect, createdBy: { select: { displayName: true } } },
        });
        if (!found) return { status: "missing-project" };
        const { createdBy, ...current } = found;
        const decision = decide({
          nameTh: current.nameTh,
          nameEn: current.nameEn,
          version: current.version,
          archived: current.archivedAt !== null,
        });
        if (decision.status === "unchanged")
          return {
            status: "unchanged",
            record: toProjectDetailRecord(current, createdBy.displayName),
          };
        if (decision.status !== "apply") return decision;
        const now = new Date();
        const changed = await tx.project.updateMany({
          where: { id: input.projectId, version: input.expectedVersion, archivedAt: null },
          data: { ...input.snapshot, version: { increment: 1 }, updatedAt: now },
        });
        if (changed.count !== 1) throw new Error("Locked Project update did not match its version");
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROJECT_UPDATED_ACTION,
            targetType: "Project",
            targetId: current.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: {
              projectCode: current.projectCode,
              fromVersion: current.version,
              toVersion: current.version + 1,
              changedFields: decision.changedFields,
            },
          },
        });
        const row = await tx.project.findUniqueOrThrow({
          where: { id: current.id },
          select: projectDetailSelect,
        });
        return { status: "updated", record: toProjectDetailRecord(row, createdBy.displayName) };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  createProject(
    input: Parameters<PropertyCatalogRepositoryPort["createProject"]>[0],
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["createProject"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        const now = new Date();
        const [created] = await tx.project.createManyAndReturn({
          data: {
            projectCode: input.projectCode,
            nameTh: input.nameTh,
            nameEn: input.nameEn,
            createdById: input.actorId,
            createdAt: now,
            updatedAt: now,
          },
          select: projectSelect,
          skipDuplicates: true,
        });
        if (!created) return { status: "duplicate-code" };
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROJECT_CREATED_ACTION,
            targetType: "Project",
            targetId: created.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: { projectCode: created.projectCode },
          },
        });
        return { status: "created", record: toProjectRecord(created, actor.displayName) };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  listProjects(
    actor: CatalogActor,
    { page, pageSize }: CatalogPage,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["listProjects"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = { archivedAt: null };
      const rows = await tx.project.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { ...projectSelect, createdBy: { select: { displayName: true } } },
      });
      return {
        records: rows.map(({ createdBy, ...row }) => toProjectRecord(row, createdBy.displayName)),
        totalItems: await tx.project.count({ where }),
      };
    });
  }

  create(
    input: Parameters<PropertyCatalogRepositoryPort["create"]>[0],
    authorize: CatalogAuthorization,
    acceptsReference: Parameters<PropertyCatalogRepositoryPort["create"]>[2],
  ): ReturnType<PropertyCatalogRepositoryPort["create"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.authorizeActor(tx, input, authorize);
        if (actor.status !== "authorized") return actor;
        const references = await this.resolvePropertyReferences(tx, input, acceptsReference);
        if (references.status !== "ok") return references;
        const { type, building, project } = references;
        const now = new Date();
        const [created] = await tx.property.createManyAndReturn({
          data: {
            propertyCode: input.propertyCode,
            internalName: input.internalName,
            propertyTypeId: input.propertyTypeId,
            legacyReference: input.legacyReference ?? null,
            areaSqm: input.areaSqm ?? null,
            bedrooms: input.bedrooms ?? null,
            bathrooms: input.bathrooms ?? null,
            floorLabel: input.floorLabel ?? null,
            directProjectId: input.directProjectId ?? null,
            buildingId: input.buildingId ?? null,
            createdById: input.actorId,
            createdAt: now,
            updatedAt: now,
          },
          select: propertySelect,
          skipDuplicates: true,
        });
        if (!created) return { status: "duplicate-code" };
        await tx.auditEvent.create({
          data: {
            actorId: input.actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY,
            action: PROPERTY_CREATED_ACTION,
            targetType: "Property",
            targetId: created.id,
            result: "SUCCEEDED",
            correlationId: input.correlationId,
            occurredAt: now,
            safeChanges: {
              propertyCode: created.propertyCode,
              propertyTypeId: type.id,
              directProjectId: input.directProjectId ?? null,
              buildingId: input.buildingId ?? null,
            },
          },
        });
        return {
          status: "created",
          record: toPropertyRecord(created, type, actor.displayName, {
            directProject: building ? null : project,
            building: building ? { ...building, project } : null,
          }),
        };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  list(
    actor: CatalogActor,
    { page, pageSize }: Parameters<PropertyCatalogRepositoryPort["list"]>[1],
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["list"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = { archivedAt: null };
      const rows = await tx.property.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          ...propertySelect,
          ...propertyContextSelect,
          propertyType: { select: catalogTypeSelect },
          createdBy: { select: { displayName: true } },
        },
      });
      const totalItems = await tx.property.count({ where });
      return {
        records: rows.map((row) =>
          toPropertyRecord(row, row.propertyType, row.createdBy.displayName, row),
        ),
        totalItems,
      };
    });
  }

  buildingChoices(
    actor: CatalogActor,
    { page, pageSize }: CatalogPage,
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["buildingChoices"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = {
        archivedAt: null,
        OR: [{ projectId: null }, { project: { archivedAt: null } }],
      };
      const rows = await tx.building.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          buildingCode: true,
          nameTh: true,
          nameEn: true,
          project: { select: projectChoiceSelect },
        },
      });
      return { records: rows, totalItems: await tx.building.count({ where }) };
    });
  }

  typeChoices(
    actor: CatalogActor,
    { page, pageSize }: Parameters<PropertyCatalogRepositoryPort["typeChoices"]>[1],
    authorize: CatalogAuthorization,
  ): ReturnType<PropertyCatalogRepositoryPort["typeChoices"]> {
    return this.readAuthorized(actor, authorize, async (tx) => {
      const where = { archivedAt: null };
      const records = await tx.propertyType.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: { id: true, nameTh: true, nameEn: true },
      });
      const totalItems = await tx.propertyType.count({ where });
      return { records, totalItems };
    });
  }

  private async resolvePropertyReferences(
    tx: Prisma.TransactionClient,
    input: PropertyInput,
    acceptsReference: (reference: { archivedAt: Date | null }) => boolean,
    checks = { type: true, context: true },
  ) {
    // Bounded foreign-reference read model: no Property Schema writes.
    await tx.$queryRaw`SELECT id FROM property_types WHERE id=${input.propertyTypeId}::uuid FOR SHARE`;
    const type = await tx.propertyType.findUnique({
      where: { id: input.propertyTypeId },
      select: catalogTypeSelect,
    });
    if (!type) return { status: "missing-type" } as const;
    if (checks.type && !acceptsReference(type)) return { status: "archived-type" } as const;
    // Lock order: actor/session -> Type -> Building (if any) -> effective Project.
    // Take the Building write lock up front: the DB link fence performs an UPDATE,
    // so taking SHARE first would introduce a lock-upgrade deadlock across actors.
    let building = null;
    let project = null;
    if (input.buildingId) {
      await tx.$queryRaw`SELECT id FROM buildings WHERE id=${input.buildingId}::uuid FOR UPDATE`;
      building = await tx.building.findUnique({
        where: { id: input.buildingId },
        select: buildingContextSelect,
      });
      if (!building) return { status: "missing-building" } as const;
      if (checks.context && !acceptsReference(building))
        return { status: "archived-building" } as const;
    }
    const projectId = building?.projectId ?? input.directProjectId;
    if (projectId) {
      await tx.$queryRaw`SELECT id FROM projects WHERE id=${projectId}::uuid FOR SHARE`;
      project = await tx.project.findUnique({
        where: { id: projectId },
        select: projectReferenceSelect,
      });
      if (!project) return { status: "missing-project" } as const;
      if (checks.context && !acceptsReference(project))
        return { status: "archived-project" } as const;
    }

    return { status: "ok", type, building, project } as const;
  }

  private async readAuthorized<T>(
    actor: CatalogActor,
    authorize: CatalogAuthorization,
    read: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await this.prisma.client.$transaction(
          async (tx) => {
            const access = await this.authorizeActor(tx, actor, authorize);
            if (access.status !== "authorized") return access;
            return { status: "ok" as const, ...(await read(tx)) };
          },
          { isolationLevel: "RepeatableRead" },
        );
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2034")
          throw error;
      }
    }
    return { status: "busy" as const };
  }

  private async authorizeActor(
    tx: Prisma.TransactionClient,
    { actorId, actorSessionId }: CatalogActor,
    authorize: CatalogAuthorization,
  ) {
    // Same account-first lock order as Identity privileged changes.
    await tx.$queryRaw`SELECT id FROM internal_users WHERE id=${actorId}::uuid FOR UPDATE`;
    const sessions = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM sessions
      WHERE id=${actorSessionId}::uuid AND user_id=${actorId}::uuid
        AND revoked_at IS NULL AND expires_at>${new Date()}
      FOR SHARE`;
    if (!sessions.length) return { status: "invalid-session" } as const;
    // Transaction-local Identity read model avoids opening another connection while holding locks.
    const user = await tx.internalUser.findUnique({
      where: { id: actorId, status: "ACTIVE" },
      select: {
        displayName: true,
        role: {
          select: {
            key: true,
            roleCapabilities: {
              where: { capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY },
              select: { capabilityKey: true },
            },
          },
        },
        grants: {
          where: { capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY },
          select: { effect: true },
        },
      },
    });
    if (!user) return { status: "invalid-session" } as const;
    const actorRole = authorize({
      actorRole: user.role.key,
      hasRoleCapability: user.role.roleCapabilities.length > 0,
      userGrant: user.grants[0]?.effect,
    });
    return actorRole
      ? ({ status: "authorized", actorRole, displayName: user.displayName } as const)
      : ({ status: "forbidden" } as const);
  }
}
