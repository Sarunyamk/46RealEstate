import { Injectable } from "@nestjs/common";
import type { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type {
  PropertySchemaRepositoryPort,
  PropertyTypePage,
  PropertyTypeMutationActor,
} from "./interfaces/property-schema-repository.interface.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY } from "./property-schema.constants.js";

@Injectable()
export class PropertySchemaRepository implements PropertySchemaRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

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
    { actorId, actorSessionId }: Pick<PropertyTypeMutationActor, "actorId" | "actorSessionId">,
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

  async listTypes({ page, pageSize }: PropertyTypePage) {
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
