import { Injectable } from "@nestjs/common";
import type { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type { AccountLinkPurpose } from "./interfaces/account-link-tokens.interface.js";
import type {
  AccountRoleChange,
  AccountRoleChangeResult,
  AccountStatusChange,
  AccountStatusContext,
  AccountStatusDecision,
  AccountStatusResult,
  CapabilityContext,
  CreateBackOfficeAccount,
  CreateBackOfficeAccountResult,
  InvitationAction,
  InvitationAuthorization,
  InvitationCancellation,
  InvitationCancellationResult,
  InvitationIssue,
  InvitationIssueResult,
  ManagedAccountRole,
  PasswordLinkRedemption,
  PasswordResetIssue,
  UserListQuery,
  UserListResult,
  UserRepositoryPort,
  PropertySchemaGrantRecord,
} from "./interfaces/user-repository.interface.js";
import {
  ACCOUNT_MANAGEMENT_AUDIT_ACTIONS,
  ACCOUNT_CREATE_CAPABILITY,
  ACCOUNT_ROLE_CAPABILITY,
  ACCOUNT_STATUS_CAPABILITY,
  INVITATION_CANCEL_CAPABILITY,
  INVITATION_ISSUE_CAPABILITY,
  PASSWORD_RESET_AUDIT_ACTIONS,
  USER_GRANT_MANAGE_CAPABILITY,
} from "./user.constants.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY } from "#api/modules/property-schema/property-schema.constants";

const userStatusFor = {
  INVITATION: "INVITED",
  PASSWORD_RESET: "ACTIVE",
} as const;

function openAccountLink(purpose: AccountLinkPurpose | undefined, now: Date) {
  return {
    ...(purpose && { purpose }),
    consumedAt: null,
    revokedAt: null,
    expiresAt: { gt: now },
  } as const;
}

@Injectable()
export class UserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  readPropertySchemaGrant(
    {
      actorId,
      actorSessionId,
      userId,
    }: Parameters<UserRepositoryPort["readPropertySchemaGrant"]>[0],
    authorize: Parameters<UserRepositoryPort["readPropertySchemaGrant"]>[1],
  ): ReturnType<UserRepositoryPort["readPropertySchemaGrant"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const actor = await this.readCapabilityContext(tx, actorId, USER_GRANT_MANAGE_CAPABILITY);
        if (!actor || !(await this.readActiveSession(tx, actorId, actorSessionId, new Date())))
          return { status: "invalid-session" };
        if (!authorize(actor)) return { status: "forbidden" };
        const target = await this.readPropertySchemaGrantTarget(tx, userId);
        if (!target) return { status: "not-found" };
        if (!authorize(actor, target.role)) return { status: "forbidden" };
        return { status: "found", record: target.record };
      },
      { isolationLevel: "RepeatableRead" },
    );
  }

  changePropertySchemaGrant(
    {
      actorId,
      actorSessionId,
      userId,
      mode,
      expectedOverride,
      correlationId,
    }: Parameters<UserRepositoryPort["changePropertySchemaGrant"]>[0],
    authorize: Parameters<UserRepositoryPort["changePropertySchemaGrant"]>[1],
  ): ReturnType<UserRepositoryPort["changePropertySchemaGrant"]> {
    return this.prisma.client.$transaction(
      async (tx) => {
        await this.lockAccountActionRows(tx, actorId, userId);
        const now = new Date();
        const actor = await this.readCapabilityContext(tx, actorId, USER_GRANT_MANAGE_CAPABILITY);
        if (!actor || !(await this.readActiveSession(tx, actorId, actorSessionId, now)))
          return "invalid-session";
        if (!authorize(actor)) return "forbidden";
        const target = await this.readPropertySchemaGrantTarget(tx, userId);
        if (!target) return "not-found";
        if (!authorize(actor, target.role)) return "forbidden";
        const current = target.record.override;
        if (current === mode) return "unchanged";
        if (current !== expectedOverride) return "stale-grant";
        const where = {
          userId_capabilityKey: { userId, capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY },
        };
        if (mode === "DEFAULT") await tx.userGrant.delete({ where });
        else
          await tx.userGrant.upsert({
            where,
            create: {
              userId,
              capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
              effect: "DENY",
              updatedAt: now,
            },
            update: { effect: "DENY", updatedAt: now },
          });
        await tx.internalUser.update({ where: { id: userId }, data: { updatedAt: now } });
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actor.actorRole,
            targetType: "InternalUser",
            targetId: userId,
            targetRoleKey: target.role,
            capabilityKey: USER_GRANT_MANAGE_CAPABILITY,
            action: ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.grantChanged,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
            safeChanges: {
              capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY,
              grant: { from: current, to: mode },
            },
          },
        });
        return "changed";
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async readPropertySchemaGrantTarget(tx: Prisma.TransactionClient, userId: string) {
    const user = await tx.internalUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        displayName: true,
        email: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        role: {
          select: {
            key: true,
            roleCapabilities: {
              where: { capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY },
              select: { capabilityKey: true },
            },
          },
        },
        grants: {
          where: { capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY },
          select: { effect: true, createdAt: true, updatedAt: true },
        },
      },
    });
    if (!user) return null;
    const grant = user.grants[0];
    const record: PropertySchemaGrantRecord = {
      userId: user.id,
      displayName: user.displayName,
      email: user.email,
      status: user.status,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      roleDefault: user.role.roleCapabilities.length > 0,
      override: grant?.effect ?? "DEFAULT",
      grantCreatedAt: grant?.createdAt ?? null,
      grantUpdatedAt: grant?.updatedAt ?? null,
    };
    return { role: user.role.key, record };
  }

  createBackOfficeAccount(
    { actorId, actorSessionId, displayName, email, role, correlationId }: CreateBackOfficeAccount,
    authorize: (actor: CapabilityContext, role: ManagedAccountRole) => boolean,
  ): Promise<CreateBackOfficeAccountResult> {
    return this.prisma.client.$transaction(
      async (tx) => {
        await this.lockAccountActionRows(tx, actorId);
        const actor = await this.readCapabilityContext(tx, actorId, ACCOUNT_CREATE_CAPABILITY);
        const now = new Date();
        if (!actor || !(await this.readActiveSession(tx, actorId, actorSessionId, now))) {
          return { status: "invalid-session" };
        }
        if (!authorize(actor, role)) return { status: "forbidden" };
        const targetRole = await tx.role.findUnique({ where: { key: role }, select: { id: true } });
        if (!targetRole) return { status: "role-unavailable" };

        const [account] = await tx.internalUser.createManyAndReturn({
          data: { displayName, email, roleId: targetRole.id, status: "INVITED" },
          skipDuplicates: true,
          select: { id: true },
        });
        if (!account) return { status: "duplicate-email" };
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: ACCOUNT_CREATE_CAPABILITY,
            action: ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.created,
            targetType: "InternalUser",
            targetId: account.id,
            targetRoleKey: role,
            result: "SUCCEEDED",
            safeChanges: { role, status: "INVITED" },
            correlationId,
            occurredAt: now,
          },
        });
        return { status: "created", id: account.id };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  async findConfiguredAccountRoles(
    roles: readonly ManagedAccountRole[],
  ): Promise<ManagedAccountRole[]> {
    if (!roles.length) return [];
    const configured = await this.prisma.client.role.findMany({
      where: { key: { in: [...roles] } },
      select: { key: true },
    });
    const keys = new Set(configured.map(({ key }) => key));
    return roles.filter((role) => keys.has(role));
  }

  async listUsers(
    { status, page, pageSize }: UserListQuery,
    roleScope?: readonly string[],
  ): Promise<UserListResult> {
    const { client } = this.prisma;
    const where = {
      ...(status && { status }),
      ...(roleScope && { role: { key: { in: [...roleScope] } } }),
    } satisfies Prisma.InternalUserWhereInput;
    const [users, totalItems] = await client.$transaction(
      [
        client.internalUser.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: {
            id: true,
            displayName: true,
            email: true,
            status: true,
            role: { select: { key: true } },
            createdAt: true,
            updatedAt: true,
          },
        }),
        client.internalUser.count({ where }),
      ],
      { isolationLevel: "RepeatableRead" },
    );
    return { records: users.map(({ role, ...user }) => ({ ...user, role: role.key })), totalItems };
  }

  findCapabilityContext(userId: string, capabilityKey: string) {
    return this.readCapabilityContext(this.prisma.client, userId, capabilityKey);
  }

  async findUsersWithPassword(userIds: string[]): Promise<Set<string>> {
    if (userIds.length === 0) return new Set();

    const users = await this.prisma.client.internalUser.findMany({
      where: { id: { in: userIds }, passwordHash: { not: "" } },
      select: { id: true },
    });
    return new Set(users.map(({ id }) => id));
  }

  async findOpenInvitationsByUser(userIds: string[], now: Date): Promise<Map<string, string>> {
    if (userIds.length === 0) return new Map();

    const invitations = await this.prisma.client.identityToken.findMany({
      where: { userId: { in: userIds }, ...openAccountLink("INVITATION", now) },
      select: { id: true, userId: true },
    });
    return new Map(invitations.map(({ id, userId }) => [userId, id]));
  }

  changeAccountStatus(
    { actorId, actorSessionId, userId, status, correlationId }: AccountStatusChange,
    decide: (context: AccountStatusContext) => AccountStatusDecision,
  ): Promise<AccountStatusResult> {
    return this.prisma.client.$transaction(
      async (tx) => {
        await this.lockAccountActionRows(tx, actorId, userId);
        const actor = await this.readCapabilityContext(tx, actorId, ACCOUNT_STATUS_CAPABILITY);
        if (!actor) return actorSessionId ? "invalid-session" : "forbidden";
        const now = new Date();
        if (actorSessionId && !(await this.readActiveSession(tx, actorId, actorSessionId, now))) {
          return "invalid-session";
        }
        const target = await tx.internalUser.findUnique({
          where: { id: userId },
          select: { status: true, passwordHash: true, role: { select: { key: true } } },
        });
        const decision = decide({
          ...actor,
          target: target && {
            role: target.role.key,
            status: target.status,
            hasPassword: Boolean(target.passwordHash),
          },
        });
        if (decision !== "apply") return decision;
        if (!target) return "not-found";

        await tx.internalUser.update({ where: { id: userId }, data: { status } });
        if (status === "DISABLED")
          await this.revokeSessionsAndLinks(tx, userId, now, "PASSWORD_RESET");
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: ACCOUNT_STATUS_CAPABILITY,
            action:
              status === "DISABLED"
                ? ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.deactivated
                : ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.reactivated,
            targetType: "InternalUser",
            targetId: userId,
            targetRoleKey: target.role.key,
            result: "SUCCEEDED",
            safeChanges: { status: { from: target.status, to: status } },
            correlationId,
            occurredAt: now,
          },
        });
        return "changed";
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  changeAccountRole(
    { actorId, actorSessionId, userId, role, correlationId }: AccountRoleChange,
    authorize: (actor: CapabilityContext, role: string) => boolean,
  ): Promise<AccountRoleChangeResult> {
    return this.prisma.client.$transaction(
      async (tx) => {
        await this.lockAccountActionRows(tx, actorId, userId);
        const actor = await this.readCapabilityContext(tx, actorId, ACCOUNT_ROLE_CAPABILITY);
        const now = new Date();
        if (!actor || !(await this.readActiveSession(tx, actorId, actorSessionId, now))) {
          return "invalid-session";
        }
        if (!authorize(actor, role)) return "forbidden";
        const target = await tx.internalUser.findUnique({
          where: { id: userId },
          select: { role: { select: { key: true } } },
        });
        if (!target) return "not-found";
        const previousRole = target.role.key;
        if (!authorize(actor, previousRole)) return "forbidden";
        if (previousRole === role) return "unchanged";

        const nextRole = await tx.role.findUnique({ where: { key: role }, select: { id: true } });
        if (!nextRole) return "role-unavailable";
        await tx.internalUser.update({ where: { id: userId }, data: { roleId: nextRole.id } });
        await tx.userGrant.deleteMany({ where: { userId, effect: "ALLOW" } });
        await this.revokeSessionsAndLinks(tx, userId, now);
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: ACCOUNT_ROLE_CAPABILITY,
            action: ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.roleChanged,
            targetType: "InternalUser",
            targetId: userId,
            targetRoleKey: previousRole,
            result: "SUCCEEDED",
            safeChanges: { role: { from: previousRole, to: role } },
            correlationId,
            occurredAt: now,
          },
        });
        return "changed";
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private lockAccountActionRows(tx: Prisma.TransactionClient, actorId: string, userId = actorId) {
    return tx.$queryRaw`
      SELECT id FROM internal_users
      WHERE id IN (${actorId}::uuid, ${userId}::uuid)
      ORDER BY id FOR UPDATE
    `;
  }

  private readActiveSession(
    tx: Prisma.TransactionClient,
    userId: string,
    sessionId: string,
    now: Date,
  ) {
    return tx.session.findUnique({
      where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: now } },
      select: { id: true },
    });
  }

  private async readCapabilityContext(
    db: Prisma.TransactionClient,
    userId: string,
    capabilityKey: string,
  ): Promise<CapabilityContext | null> {
    const user = await db.internalUser.findUnique({
      where: { id: userId, status: "ACTIVE" },
      select: {
        role: {
          select: {
            key: true,
            roleCapabilities: { where: { capabilityKey }, select: { capabilityKey: true } },
          },
        },
        grants: { where: { capabilityKey }, select: { effect: true } },
      },
    });
    if (!user) return null;

    return {
      actorRole: user.role.key,
      hasRoleCapability: user.role.roleCapabilities.length > 0,
      userGrant: user.grants[0]?.effect,
    };
  }

  issueInvitation(
    input: InvitationIssue,
    authorize: InvitationAuthorization,
  ): Promise<InvitationIssueResult> {
    const { userId, actorId, tokenDigest, validForMs, correlationId } = input;
    return this.prisma.client.$transaction(
      async (tx) => {
        const context = await this.readInvitationActionContext(
          tx,
          input,
          INVITATION_ISSUE_CAPABILITY,
          authorize,
        );
        if (context.status !== "eligible") return { status: context.status };
        const { actorRole, targetRole, email, now } = context;
        const expiresAt = await this.createAccountLink(tx, {
          userId,
          tokenDigest,
          validForMs,
          now,
          purpose: "INVITATION",
        });
        if (!expiresAt) return { status: "already-issued" };
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actorRole,
            capabilityKey: INVITATION_ISSUE_CAPABILITY,
            action: ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.invitationIssued,
            targetType: "InternalUser",
            targetId: userId,
            targetRoleKey: targetRole,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
          },
        });
        return { status: "issued", email, expiresAt };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  cancelInvitation(
    input: InvitationCancellation,
    authorize: InvitationAuthorization,
  ): Promise<InvitationCancellationResult> {
    const { userId, actorId, correlationId, invitationId } = input;
    return this.prisma.client.$transaction(
      async (tx) => {
        const context = await this.readInvitationActionContext(
          tx,
          input,
          INVITATION_CANCEL_CAPABILITY,
          authorize,
        );
        if (context.status !== "eligible") return context.status;
        const { actorRole, targetRole, now } = context;
        const { count } = await tx.identityToken.updateMany({
          where: { id: invitationId, userId, ...openAccountLink("INVITATION", now) },
          data: { revokedAt: now },
        });
        if (!count) return "unchanged";
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actorRole,
            capabilityKey: INVITATION_CANCEL_CAPABILITY,
            action: ACCOUNT_MANAGEMENT_AUDIT_ACTIONS.invitationCancelled,
            targetType: "InternalUser",
            targetId: userId,
            targetRoleKey: targetRole,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
          },
        });
        return "cancelled";
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async readInvitationActionContext(
    tx: Prisma.TransactionClient,
    { userId, actorId, actorSessionId }: InvitationAction,
    capabilityKey: string,
    authorize: InvitationAuthorization,
  ) {
    await this.lockAccountActionRows(tx, actorId, userId);
    const actor = await this.readCapabilityContext(tx, actorId, capabilityKey);
    if (!actor) return { status: actorSessionId ? "invalid-session" : "invalid-actor" } as const;
    const now = new Date();
    if (actorSessionId && !(await this.readActiveSession(tx, actorId, actorSessionId, now))) {
      return { status: "invalid-session" } as const;
    }
    if (!authorize(actor)) return { status: "forbidden" } as const;
    const user = await tx.internalUser.findUnique({
      where: { id: userId },
      select: { email: true, status: true, role: { select: { key: true } } },
    });
    if (!user) return { status: "not-invited" } as const;
    if (!authorize(actor, user.role.key)) return { status: "forbidden" } as const;
    if (user.status !== "INVITED") return { status: "not-invited" } as const;
    return {
      status: "eligible",
      actorRole: actor.actorRole,
      targetRole: user.role.key,
      email: user.email,
      now,
    } as const;
  }

  async issuePasswordReset({ email, tokenDigest, validForMs, correlationId }: PasswordResetIssue) {
    const candidate = await this.prisma.client.internalUser.findUnique({
      where: { email, status: "ACTIVE" },
      select: { id: true },
    });
    if (!candidate) return null;

    return this.prisma.client.$transaction(
      async (tx) => {
        const user = await this.lockUserForLink(tx, candidate.id, "PASSWORD_RESET");
        if (!user || user.email !== email) return null;

        const now = new Date();
        const expiresAt = await this.createAccountLink(tx, {
          userId: user.id,
          tokenDigest,
          validForMs,
          now,
          purpose: "PASSWORD_RESET",
        });
        if (!expiresAt) return null;
        await tx.auditEvent.create({
          data: {
            action: PASSWORD_RESET_AUDIT_ACTIONS.requested,
            targetType: "InternalUser",
            targetId: user.id,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
          },
        });
        return { email: user.email, expiresAt };
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  findUserForPasswordLink(
    tokenDigest: Uint8Array<ArrayBuffer>,
    purpose: AccountLinkPurpose,
    now: Date,
  ) {
    return this.prisma.client.identityToken.findUnique({
      where: {
        tokenDigest,
        ...openAccountLink(purpose, now),
        user: { status: userStatusFor[purpose] },
      },
      select: { userId: true },
    });
  }

  redeemPasswordLink({
    purpose,
    userId,
    tokenDigest,
    passwordHash,
    correlationId,
  }: PasswordLinkRedemption) {
    return this.prisma.client.$transaction(
      async (tx) => {
        // Lock the user first, then recheck the token after hashing outside the transaction.
        const user = await this.lockUserForLink(tx, userId, purpose);
        if (!user) return false;

        const now = new Date();
        const consumed = await tx.identityToken.updateMany({
          where: {
            tokenDigest,
            userId: user.id,
            ...openAccountLink(purpose, now),
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) return false;

        const updated = await tx.internalUser.update({
          where: { id: user.id },
          data: { status: "ACTIVE", passwordHash },
          select: { role: { select: { key: true } } },
        });
        const isReset = purpose === "PASSWORD_RESET";
        if (isReset) await this.revokeSessionsAndLinks(tx, userId, now, "PASSWORD_RESET");
        await tx.auditEvent.create({
          data: {
            actorId: user.id,
            actorRoleKey: updated.role.key,
            action: isReset ? PASSWORD_RESET_AUDIT_ACTIONS.completed : "user.invitation.accepted",
            targetType: "InternalUser",
            targetId: user.id,
            result: "SUCCEEDED",
            ...(isReset ? {} : { safeChanges: { status: { from: "INVITED", to: "ACTIVE" } } }),
            correlationId,
            occurredAt: now,
          },
        });
        return true;
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async revokeSessionsAndLinks(
    tx: Prisma.TransactionClient,
    userId: string,
    now: Date,
    purpose?: AccountLinkPurpose,
  ) {
    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.identityToken.updateMany({
      where: { userId, ...openAccountLink(purpose, now) },
      data: { revokedAt: now },
    });
  }

  private async createAccountLink(
    tx: Prisma.TransactionClient,
    {
      userId,
      tokenDigest,
      validForMs,
      now,
      purpose,
    }: {
      userId: string;
      tokenDigest: Uint8Array<ArrayBuffer>;
      validForMs: number;
      now: Date;
      purpose: AccountLinkPurpose;
    },
  ) {
    const existing = await tx.identityToken.findFirst({
      where: { userId, ...openAccountLink(purpose, now) },
      select: { id: true },
    });
    if (existing) return null;

    const expiresAt = new Date(now.getTime() + validForMs);
    await tx.identityToken.create({
      data: { userId, tokenDigest, purpose, createdAt: now, expiresAt },
      select: { id: true },
    });
    return expiresAt;
  }

  private async lockUserForLink(
    tx: Prisma.TransactionClient,
    userId: string,
    purpose: AccountLinkPurpose,
  ) {
    const [user] = await tx.$queryRaw<{ id: string; email: string }[]>`
      SELECT id, email FROM internal_users
      WHERE id = ${userId}::uuid AND status = ${userStatusFor[purpose]}::internal_user_status
      FOR UPDATE
    `;
    return user;
  }
}
