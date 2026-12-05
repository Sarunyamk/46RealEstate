import type { AUDIT_RESULTS } from "../audit.constants.js";

export const AUDIT_REPOSITORY = Symbol("AUDIT_REPOSITORY");

export type AuditScope =
  | { kind: "all" }
  | { kind: "managed-accounts"; roles: readonly string[]; actions: readonly string[] }
  | { kind: "own"; excludedActions: readonly string[] };

export interface AuditPage {
  page: number;
  pageSize: number;
}

export interface AuditEventRecord {
  id: string;
  actorId: string | null;
  actorDisplayName: string | null;
  actorRoleKey: string | null;
  targetId: string | null;
  targetDisplayName: string | null;
  action: string;
  result: (typeof AUDIT_RESULTS)[number];
  occurredAt: Date;
  createdAt: Date;
}

export interface AuditRepositoryPort {
  readAccountEvents(
    input: AuditPage & {
      scope: AuditScope;
      actorId: string;
      actorRole: string;
      correlationId: string;
    },
  ): Promise<{ records: AuditEventRecord[]; totalItems: number }>;
}
