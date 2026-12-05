import { Injectable } from "@nestjs/common";
import type { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type { AccountLinkPurpose } from "./interfaces/account-link-tokens.interface.js";
import type {
  AccountStatusChange,
  AccountStatusContext,
  AccountStatusDecision,
  AccountStatusResult,
  CapabilityContext,
  InvitationIssue,
  InvitationIssueResult,
  PasswordLinkRedemption,
  PasswordResetIssue,
  UserListQuery,
  UserListResult,
  UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";
import { ACCOUNT_STATUS_CAPABILITY, INVITATION_ISSUE_CAPABILITY } from "./user.constants.js";

const userStatusFor = {
  INVITATION: "INVITED",
  PASSWORD_RESET: "ACTIVE",
} as const;

function openAccountLink(purpose: AccountLinkPurpose, now: Date) {
  return {
    purpose,
    consumedAt: null,
    revokedAt: null,
    expiresAt: { gt: now },
  } as const;
}

@Injectable()
export class UserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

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

  async findUsersWithOpenInvitations(userIds: string[], now: Date): Promise<Set<string>> {
    if (userIds.length === 0) return new Set();

    const invitations = await this.prisma.client.identityToken.findMany({
      where: { userId: { in: userIds }, ...openAccountLink("INVITATION", now) },
      select: { userId: true },
    });
    return new Set(invitations.map(({ userId }) => userId));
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
        if (status === "DISABLED") await this.revokeSessionsAndResetLinks(tx, userId, now);
        await tx.auditEvent.create({
          data: {
            actorId,
            actorRoleKey: actor.actorRole,
            capabilityKey: ACCOUNT_STATUS_CAPABILITY,
            action: status === "DISABLED" ? "user.deactivated" : "user.reactivated",
            targetType: "InternalUser",
            targetId: userId,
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

  private lockAccountActionRows(tx: Prisma.TransactionClient, actorId: string, userId: string) {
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
    { userId, actorId, actorSessionId, tokenDigest, validForMs, correlationId }: InvitationIssue,
    canInvite: (actor: CapabilityContext, targetRole?: string) => boolean,
  ): Promise<InvitationIssueResult> {
    return this.prisma.client.$transaction(
      async (tx) => {
        await this.lockAccountActionRows(tx, actorId, userId);
        const actor = await this.readCapabilityContext(tx, actorId, INVITATION_ISSUE_CAPABILITY);
        if (!actor) return { status: actorSessionId ? "invalid-session" : "invalid-actor" };
        const now = new Date();
        if (actorSessionId && !(await this.readActiveSession(tx, actorId, actorSessionId, now))) {
          return { status: "invalid-session" };
        }
        if (!canInvite(actor)) return { status: "forbidden" };
        const user = await tx.internalUser.findUnique({
          where: { id: userId },
          select: { email: true, status: true, role: { select: { key: true } } },
        });
        if (!user) return { status: "not-invited" };
        if (!canInvite(actor, user.role.key)) return { status: "forbidden" };
        if (user.status !== "INVITED") return { status: "not-invited" };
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
            actorRoleKey: actor.actorRole,
            capabilityKey: INVITATION_ISSUE_CAPABILITY,
            action: "user.invitation.issued",
            targetType: "InternalUser",
            targetId: userId,
            result: "SUCCEEDED",
            correlationId,
            occurredAt: now,
          },
        });
        return { status: "issued", email: user.email, expiresAt };
      },
      { isolationLevel: "ReadCommitted" },
    );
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
            action: "user.password.reset.requested",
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
        if (isReset) await this.revokeSessionsAndResetLinks(tx, userId, now);
        await tx.auditEvent.create({
          data: {
            actorId: user.id,
            actorRoleKey: updated.role.key,
            action: isReset ? "user.password.reset" : "user.invitation.accepted",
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

  private async revokeSessionsAndResetLinks(
    tx: Prisma.TransactionClient,
    userId: string,
    now: Date,
  ) {
    await tx.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.identityToken.updateMany({
      where: { userId, ...openAccountLink("PASSWORD_RESET", now) },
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
