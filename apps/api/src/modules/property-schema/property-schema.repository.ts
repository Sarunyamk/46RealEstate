import { Injectable } from "@nestjs/common";
import { PrismaService } from "#api/platform/database/prisma.service";
import type {
  PropertySchemaRepositoryPort,
  PropertyTypePage,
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
        // Share the account lock used by identity mutations before rechecking access.
        await tx.$queryRaw`SELECT id FROM internal_users WHERE id = ${actorId}::uuid FOR UPDATE`;
        const now = new Date();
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
        if (!session) return { status: "invalid-session" };
        const actorRole = await authorize();
        if (!actorRole) return { status: "forbidden" };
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
