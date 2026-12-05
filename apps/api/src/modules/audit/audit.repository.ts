import { Injectable } from "@nestjs/common";
import { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import { AUDIT_EVENTS_READ_CAPABILITY } from "./audit.constants.js";
import type {
  AuditEventRecord,
  AuditRepositoryPort,
  AuditScope,
} from "./interfaces/audit-repository.interface.js";

function accountScope(scope: AuditScope, actorId: string) {
  switch (scope.kind) {
    case "all":
      return Prisma.empty;
    case "own":
      return Prisma.sql`
        AND event.actor_id = ${actorId}::uuid
        AND event.action NOT IN (${Prisma.join(scope.excludedActions)})`;
    case "managed-accounts":
      return Prisma.sql`
        AND event.action IN (${Prisma.join(scope.actions)})
        AND EXISTS (
          SELECT 1
          FROM internal_users AS account
          JOIN roles AS role ON role.id = account.role_id
          WHERE account.id = event.target_id AND role.key IN (${Prisma.join(scope.roles)})
        )`;
  }
}

@Injectable()
export class AuditRepository implements AuditRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  readAccountEvents({
    page,
    pageSize,
    scope,
    actorId,
    actorRole,
    correlationId,
  }: Parameters<AuditRepositoryPort["readAccountEvents"]>[0]) {
    const from = Prisma.sql`
      FROM audit_events AS event
      WHERE event.target_type = 'InternalUser' ${accountScope(scope, actorId)}`;
    return this.prisma.client.$transaction(
      async (tx) => {
        const records = await tx.$queryRaw<AuditEventRecord[]>`
        SELECT event.id, event.actor_id AS "actorId", event.actor_role_key AS "actorRoleKey",
               event.target_id AS "targetId", event.action, event.result::text,
               event.occurred_at AS "occurredAt", event.created_at AS "createdAt"
        ${from}
        ORDER BY event.occurred_at DESC, event.id DESC
        LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`;
        const [count] = await tx.$queryRaw<[{ total: bigint }]>`SELECT count(*) AS total ${from}`;
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actorRole,
            capabilityKey: AUDIT_EVENTS_READ_CAPABILITY,
            action: "audit.events.viewed",
            targetType: "AuditEvent",
            result: "SUCCEEDED",
            correlationId,
          },
        });
        return { records, totalItems: Number(count.total) };
      },
      { isolationLevel: "RepeatableRead" },
    );
  }
}
