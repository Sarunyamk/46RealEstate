import {
  attributeDefinitionSelect,
  toAttributeDefinitionRecord,
} from "./persistence/attribute-definition.projection.js";
import { Injectable } from "@nestjs/common";
import { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type {
  PropertySchemaRepositoryPort,
  PropertySchemaPage,
  PropertySchemaMutationActor,
} from "./interfaces/property-schema-repository.interface.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY } from "./property-schema.constants.js";
import type { AttributeDefinitionInput } from "./schemas/attribute-definition.schema.js";

@Injectable()
export class PropertySchemaRepository implements PropertySchemaRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  deprecateAttribute(
    {
      definitionId,
      expectedVersion,
      ...actor
    }: Parameters<PropertySchemaRepositoryPort["deprecateAttribute"]>[0],
    authorize: Parameters<PropertySchemaRepositoryPort["deprecateAttribute"]>[1],
  ): ReturnType<PropertySchemaRepositoryPort["deprecateAttribute"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const access = await this.authorizeWrite(tx, actor, authorize, new Date());
        if (access.status !== "authorized") return access;
        await tx.$queryRaw`SELECT id FROM attribute_definitions WHERE id = ${definitionId}::uuid FOR UPDATE`;
        const definition = await tx.attributeDefinition.findUnique({
          where: { id: definitionId },
          select: {
            deprecatedAt: true,
            versions: { orderBy: { version: "desc" }, take: 1, select: { version: true } },
          },
        });
        if (!definition || !definition.versions.length) return { status: "not-found" };
        if (definition.deprecatedAt) return { status: "unchanged" };
        if (definition.versions[0]!.version !== expectedVersion) return { status: "stale-version" };
        const now = new Date();
        await tx.attributeDefinition.update({
          where: { id: definitionId },
          data: { deprecatedAt: now, updatedAt: now },
        });
        await tx.auditEvent.create({
          data: {
            actorId: actor.actorId,
            actorRoleKey: access.actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.attribute.deprecated",
            targetType: "AttributeDefinition",
            targetId: definitionId,
            result: "SUCCEEDED",
            correlationId: actor.correlationId,
            occurredAt: now,
            safeChanges: {
              before: { deprecatedAt: null },
              after: { deprecatedAt: now.toISOString(), version: expectedVersion },
            },
          },
        });
        return { status: "deprecated" };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  updateAttribute(
    {
      definitionId,
      update,
      ...actor
    }: Parameters<PropertySchemaRepositoryPort["updateAttribute"]>[0],
    authorize: Parameters<PropertySchemaRepositoryPort["updateAttribute"]>[1],
    revise: Parameters<PropertySchemaRepositoryPort["updateAttribute"]>[2],
  ): ReturnType<PropertySchemaRepositoryPort["updateAttribute"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const access = await this.authorizeWrite(tx, actor, authorize, new Date());
        if (access.status !== "authorized") return access;
        await tx.$queryRaw`SELECT id FROM attribute_definitions WHERE id = ${definitionId}::uuid FOR UPDATE`;
        const definition = await tx.attributeDefinition.findUnique({
          where: { id: definitionId },
          select: { ...attributeDefinitionSelect, deprecatedAt: true },
        });
        if (!definition || !definition.versions.length) return { status: "not-found" };
        if (definition.deprecatedAt) return { status: "deprecated" };
        const current = toAttributeDefinitionRecord(definition);
        if (current.version !== update.expectedVersion) return { status: "stale-version" };
        const revision = revise(current);
        if (revision.status === "invalid-input") return revision;
        if (revision.status === "unchanged")
          return {
            status: "unchanged",
            id: definitionId,
            versionId: current.versionId,
            version: current.version,
          };
        const { propertyTypeIds } = revision.snapshot;
        await tx.$queryRaw(
          Prisma.sql`SELECT id FROM property_types WHERE id IN (${Prisma.join(propertyTypeIds.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR SHARE`,
        );
        const eligible = await tx.propertyType.count({
          where: {
            id: { in: propertyTypeIds },
            OR: [{ archivedAt: null }, { id: { in: current.propertyTypeIds } }],
          },
        });
        if (eligible !== propertyTypeIds.length) return { status: "invalid-types" };
        const version = current.version + 1;
        const created = await this.insertAttributeSnapshot(
          tx,
          definitionId,
          version,
          actor.actorId,
          revision.snapshot,
        );
        const now = new Date();
        await tx.attributeDefinition.update({
          where: { id: definitionId },
          data: { updatedAt: now },
        });
        await tx.auditEvent.create({
          data: {
            actorId: actor.actorId,
            actorRoleKey: access.actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.attribute.updated",
            targetType: "AttributeDefinition",
            targetId: definitionId,
            result: "SUCCEEDED",
            correlationId: actor.correlationId,
            occurredAt: now,
            safeChanges: {
              before: { version: current.version, versionId: current.versionId },
              after: { version, versionId: created.id },
            },
          },
        });
        return { status: "updated", id: definitionId, versionId: created.id, version };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  createAttribute(
    {
      actorId,
      actorSessionId,
      correlationId,
      propertyTypeIds,
      options,
      key,
      ...snapshot
    }: Parameters<PropertySchemaRepositoryPort["createAttribute"]>[0],
    authorize: () => Promise<string | null>,
  ): ReturnType<PropertySchemaRepositoryPort["createAttribute"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const now = new Date();
        const access = await this.authorizeWrite(tx, { actorId, actorSessionId }, authorize, now);
        if (access.status !== "authorized") return access;
        // Share-lock applicability in deterministic order against concurrent type archive.
        await tx.$queryRaw(
          Prisma.sql`SELECT id FROM property_types WHERE id IN (${Prisma.join(propertyTypeIds.map((id) => Prisma.sql`${id}::uuid`))}) ORDER BY id FOR SHARE`,
        );
        const active = await tx.propertyType.count({
          where: { id: { in: propertyTypeIds }, archivedAt: null },
        });
        if (active !== propertyTypeIds.length) return { status: "invalid-types" };
        const [definition] = await tx.attributeDefinition.createManyAndReturn({
          data: { key, createdById: actorId },
          skipDuplicates: true,
          select: { id: true },
        });
        if (!definition) return { status: "duplicate-key" };
        const version = await this.insertAttributeSnapshot(tx, definition.id, 1, actorId, {
          key,
          options,
          propertyTypeIds,
          ...snapshot,
        });
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: access.actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.attribute.created",
            targetType: "AttributeDefinition",
            targetId: definition.id,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
            safeChanges: { key, version: 1, dataType: snapshot.dataType, propertyTypeIds },
          },
        });
        return { status: "created", id: definition.id, versionId: version.id, version: 1 };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async insertAttributeSnapshot(
    tx: Prisma.TransactionClient,
    definitionId: string,
    version: number,
    actorId: string,
    input: AttributeDefinitionInput,
  ) {
    const { key: _key, options, propertyTypeIds, ...snapshot } = input;
    const created = await tx.attributeDefinitionVersion.create({
      data: { ...snapshot, definitionId, version, createdById: actorId },
      select: { id: true },
    });
    if (options.length)
      await tx.attributeOption.createMany({
        data: options.map((option) => ({ ...option, versionId: created.id })),
      });
    await tx.attributeTypeAssignment.createMany({
      data: propertyTypeIds.map((propertyTypeId) => ({ propertyTypeId, versionId: created.id })),
    });
    return created;
  }

  async listAttributes({
    page,
    pageSize,
  }: PropertySchemaPage): ReturnType<PropertySchemaRepositoryPort["listAttributes"]> {
    const where = { deprecatedAt: null, versions: { some: {} } };
    const [definitions, totalItems] = await this.prisma.client.$transaction(
      [
        this.prisma.client.attributeDefinition.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: attributeDefinitionSelect,
        }),
        this.prisma.client.attributeDefinition.count({ where }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    return { totalItems, records: definitions.map(toAttributeDefinitionRecord) };
  }
  createType(
    {
      actorId,
      actorSessionId,
      correlationId,
      ...type
    }: Parameters<PropertySchemaRepositoryPort["createType"]>[0],
    authorize: () => Promise<string | null>,
  ): ReturnType<PropertySchemaRepositoryPort["createType"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const now = new Date();
        const access = await this.authorizeWrite(tx, { actorId, actorSessionId }, authorize, now);
        if (access.status !== "authorized") return access;
        const { actorRole } = access;
        const [created] = await tx.propertyType.createManyAndReturn({
          data: { ...type, createdById: actorId },
          skipDuplicates: true,
          select: { id: true },
        });
        if (!created) return { status: "duplicate-key" };
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.type.created",
            targetType: "PropertyType",
            targetId: created.id,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
            safeChanges: { key: type.key, group: type.group },
          },
        });
        return { status: "created", id: created.id };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  updateType(
    { typeId, changes, ...actor }: Parameters<PropertySchemaRepositoryPort["updateType"]>[0],
    authorize: () => Promise<string | null>,
  ): ReturnType<PropertySchemaRepositoryPort["updateType"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const now = new Date();
        const access = await this.authorizeWrite(tx, actor, authorize, now);
        if (access.status !== "authorized") return access;
        await tx.$queryRaw`SELECT id FROM property_types WHERE id = ${typeId}::uuid FOR UPDATE`;
        const type = await tx.propertyType.findUnique({
          where: { id: typeId },
          select: { nameTh: true, nameEn: true, group: true, archivedAt: true },
        });
        if (!type) return { status: "not-found" };
        if (type.archivedAt) return { status: "archived" };
        const before = { nameTh: type.nameTh, nameEn: type.nameEn, group: type.group };
        const after = { ...before, ...changes };
        if (
          before.nameTh === after.nameTh &&
          before.nameEn === after.nameEn &&
          before.group === after.group
        ) {
          return { status: "unchanged" };
        }
        await tx.propertyType.update({ where: { id: typeId }, data: changes });
        await tx.auditEvent.create({
          data: {
            actorId: actor.actorId,
            actorRoleKey: access.actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.type.updated",
            targetType: "PropertyType",
            targetId: typeId,
            result: "SUCCEEDED",
            correlationId: actor.correlationId,
            occurredAt: now,
            safeChanges: { before, after },
          },
        });
        return { status: "updated" };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  archiveType(
    { typeId, ...actor }: Parameters<PropertySchemaRepositoryPort["archiveType"]>[0],
    authorize: () => Promise<string | null>,
  ): ReturnType<PropertySchemaRepositoryPort["archiveType"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const now = new Date();
        const access = await this.authorizeWrite(tx, actor, authorize, now);
        if (access.status !== "authorized") return access;
        await tx.$queryRaw`SELECT id FROM property_types WHERE id = ${typeId}::uuid FOR UPDATE`;
        const type = await tx.propertyType.findUnique({
          where: { id: typeId },
          select: { archivedAt: true },
        });
        if (!type) return { status: "not-found" };
        if (type.archivedAt) return { status: "unchanged" };
        await tx.propertyType.update({
          where: { id: typeId },
          data: { archivedAt: now, updatedAt: now },
        });
        await tx.auditEvent.create({
          data: {
            actorId: actor.actorId,
            actorRoleKey: access.actorRole,
            capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
            action: "property.type.archived",
            targetType: "PropertyType",
            targetId: typeId,
            result: "SUCCEEDED",
            correlationId: actor.correlationId,
            occurredAt: now,
            safeChanges: { before: { archivedAt: null }, after: { archivedAt: now.toISOString() } },
          },
        });
        return { status: "archived" };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async authorizeWrite(
    tx: Prisma.TransactionClient,
    { actorId, actorSessionId }: Pick<PropertySchemaMutationActor, "actorId" | "actorSessionId">,
    authorize: () => Promise<string | null>,
    now: Date,
  ) {
    // Serialize schema writes with account lifecycle changes before checking access.
    await tx.$queryRaw`SELECT id FROM internal_users WHERE id = ${actorId}::uuid FOR UPDATE`;
    const session = await tx.session.findUnique({
      where: {
        id: actorSessionId,
        userId: actorId,
        revokedAt: null,
        expiresAt: { gt: now },
        user: { status: "ACTIVE" },
      },
      select: { id: true },
    });
    if (!session) return { status: "invalid-session" } as const;
    const actorRole = await authorize();
    if (!actorRole) return { status: "forbidden" } as const;
    return { status: "authorized", actorRole } as const;
  }

  async listTypes({ page, pageSize }: PropertySchemaPage) {
    const where = { archivedAt: null };
    const [records, totalItems] = await this.prisma.client.$transaction(
      [
        this.prisma.client.propertyType.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: {
            id: true,
            key: true,
            group: true,
            nameTh: true,
            nameEn: true,
            createdById: true,
            createdAt: true,
            updatedAt: true,
          },
        }),
        this.prisma.client.propertyType.count({ where }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    return { records, totalItems };
  }
}
