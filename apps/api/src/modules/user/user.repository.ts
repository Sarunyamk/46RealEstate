import { Injectable } from "@nestjs/common";
import type { Prisma } from "#api/generated/prisma/client";
import { PrismaService } from "#api/platform/database/prisma.service";
import type { AccountLinkPurpose } from "./interfaces/account-link-tokens.interface.js";
import type {
  InvitationIssue,
  InvitationIssueResult,
  PasswordLinkRedemption,
  PasswordResetIssue,
  UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";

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

  issueInvitation({
    userId,
    actorId,
    tokenDigest,
    validForMs,
    correlationId,
  }: InvitationIssue): Promise<InvitationIssueResult> {
    return this.prisma.client.$transaction(
      async (tx) => {
        const user = await this.lockUserForLink(tx, userId, "INVITATION");
        if (!user) return { status: "not-invited" };

        const actor = await tx.internalUser.findUnique({
          where: { id: actorId, status: "ACTIVE" },
          select: { role: { select: { key: true } } },
        });
        if (!actor) return { status: "invalid-actor" };

        const now = new Date();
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
            actorRoleKey: actor.role.key,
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
        if (isReset) {
          await tx.session.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: now },
          });
          await tx.identityToken.updateMany({
            where: { userId, ...openAccountLink(purpose, now) },
            data: { revokedAt: now },
          });
        }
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
