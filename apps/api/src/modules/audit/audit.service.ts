import { Inject, Injectable } from "@nestjs/common";
import {
  ACCOUNT_MANAGEMENT_AUDIT_ACTIONS,
  PASSWORD_RESET_AUDIT_ACTIONS,
  STAFF_ACCOUNT_ROLES,
} from "#api/modules/user/user.constants";
import { UserService } from "#api/modules/user/user.service";
import { AUDIT_EVENTS_READ_CAPABILITY, AUDIT_EVENT_MAX_PAGE } from "./audit.constants.js";
import {
  AUDIT_REPOSITORY,
  type AuditPage,
  type AuditRepositoryPort,
  type AuditScope,
} from "./interfaces/audit-repository.interface.js";

const scopes: ReadonlyMap<string, AuditScope> = new Map<string, AuditScope>([
  ["superadmin", { kind: "all" }],
  [
    "admin",
    {
      kind: "managed-accounts",
      roles: STAFF_ACCOUNT_ROLES,
      actions: Object.values(ACCOUNT_MANAGEMENT_AUDIT_ACTIONS),
    },
  ],
  ["manager", { kind: "own", excludedActions: Object.values(PASSWORD_RESET_AUDIT_ACTIONS) }],
]);

@Injectable()
export class AuditService {
  constructor(
    private readonly users: UserService,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepositoryPort,
  ) {}

  async listAccountEvents(actorId: string, query: AuditPage, correlationId: string) {
    const actorRole = await this.users.roleWithCapability(actorId, AUDIT_EVENTS_READ_CAPABILITY);
    if (!actorRole) return null;
    const scope = scopes.get(actorRole);
    if (!scope) return null;

    const { records, totalItems } = await this.audit.readAccountEvents({
      ...query,
      scope,
      actorId,
      actorRole,
      correlationId,
    });
    return {
      ...query,
      items: records.map(({ occurredAt, createdAt, ...event }) => ({
        ...event,
        occurredAt: occurredAt.toISOString(),
        createdAt: createdAt.toISOString(),
      })),
      totalItems,
      totalPages: Math.min(Math.ceil(totalItems / query.pageSize), AUDIT_EVENT_MAX_PAGE),
    };
  }
}
