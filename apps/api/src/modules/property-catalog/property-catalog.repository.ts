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
  BUILDING_CREATED_ACTION,
} from "./property-catalog.constants.js";
import {
  propertySelect,
  catalogTypeSelect,
  toPropertyRecord,
  buildingContextSelect,
  propertyContextSelect,
} from "./persistence/property.projection.js";
import {
  projectSelect,
  toProjectRecord,
  projectChoiceSelect,
  projectReferenceSelect,
} from "./persistence/project.projection.js";
import { buildingSelect, toBuildingRecord } from "./persistence/building.projection.js";

@Injectable()
export class PropertyCatalogRepository implements PropertyCatalogRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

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
    return this.readPage(actor, authorize, async (tx) => {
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
    return this.readPage(actor, authorize, async (tx) => {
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
    return this.readPage(actor, authorize, async (tx) => {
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
        // Bounded foreign-reference read model: no Property Schema writes.
        await tx.$queryRaw`SELECT id FROM property_types WHERE id=${input.propertyTypeId}::uuid FOR SHARE`;
        const type = await tx.propertyType.findUnique({
          where: { id: input.propertyTypeId },
          select: catalogTypeSelect,
        });
        if (!type) return { status: "missing-type" };
        if (!acceptsReference(type)) return { status: "archived-type" };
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
          if (!building) return { status: "missing-building" };
          if (!acceptsReference(building)) return { status: "archived-building" };
        }
        const projectId = building?.projectId ?? input.directProjectId;
        if (projectId) {
          await tx.$queryRaw`SELECT id FROM projects WHERE id=${projectId}::uuid FOR SHARE`;
          project = await tx.project.findUnique({
            where: { id: projectId },
            select: projectReferenceSelect,
          });
          if (!project) return { status: "missing-project" };
          if (!acceptsReference(project)) return { status: "archived-project" };
        }
        const now = new Date();
        const [created] = await tx.property.createManyAndReturn({
          data: {
            propertyCode: input.propertyCode,
            internalName: input.internalName,
            propertyTypeId: input.propertyTypeId,
            legacyReference: input.legacyReference ?? null,
            areaSqm: input.areaSqm ?? null,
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
    return this.readPage(actor, authorize, async (tx) => {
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
    return this.readPage(actor, authorize, async (tx) => {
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
    return this.readPage(actor, authorize, async (tx) => {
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

  private async readPage<T>(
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
