import { Injectable } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../platform/database/prisma.service.js";
import type {
  InvitationAcceptance,
  InvitationIssue,
  InvitationIssueResult,
  UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";

function openInvitation(now: Date) {
  return {
    purpose: "INVITATION",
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
        const user = await this.lockInvitedUser(tx, userId);
        if (!user) return { status: "not-invited" };

        const actor = await tx.internalUser.findUnique({
          where: { id: actorId, status: "ACTIVE" },
          select: { role: { select: { key: true } } },
        });
        if (!actor) return { status: "invalid-actor" };

        const now = new Date();
        const existing = await tx.identityToken.findFirst({
          where: { userId, ...openInvitation(now) },
          select: { id: true },
        });
        if (existing) return { status: "already-issued" };

        const expiresAt = new Date(now.getTime() + validForMs);
        await tx.identityToken.create({
          data: { userId, tokenDigest, purpose: "INVITATION", createdAt: now, expiresAt },
          select: { id: true },
        });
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

  findInvitedUser(tokenDigest: Uint8Array<ArrayBuffer>, now: Date) {
    return this.prisma.client.identityToken.findUnique({
      where: {
        tokenDigest,
        ...openInvitation(now),
        user: { status: "INVITED" },
      },
      select: { userId: true },
    });
  }

  acceptInvitation({ userId, tokenDigest, passwordHash, correlationId }: InvitationAcceptance) {
    return this.prisma.client.$transaction(
      async (tx) => {
        // Lock the user first, then recheck the token after hashing outside the transaction.
        const user = await this.lockInvitedUser(tx, userId);
        if (!user) return false;

        const now = new Date();
        const consumed = await tx.identityToken.updateMany({
          where: {
            tokenDigest,
            userId: user.id,
            ...openInvitation(now),
          },
          data: { consumedAt: now },
        });
        if (consumed.count !== 1) return false;

        const updated = await tx.internalUser.update({
          where: { id: user.id },
          data: { status: "ACTIVE", passwordHash },
          select: { role: { select: { key: true } } },
        });
        await tx.auditEvent.create({
          data: {
            actorId: user.id,
            actorRoleKey: updated.role.key,
            action: "user.invitation.accepted",
            targetType: "InternalUser",
            targetId: user.id,
            result: "SUCCEEDED",
            safeChanges: { status: { from: "INVITED", to: "ACTIVE" } },
            correlationId,
            occurredAt: now,
          },
        });
        return true;
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  private async lockInvitedUser(tx: Prisma.TransactionClient, userId: string) {
    const [user] = await tx.$queryRaw<{ id: string; email: string }[]>`
      SELECT id, email FROM internal_users
      WHERE id = ${userId}::uuid AND status = 'INVITED'
      FOR UPDATE
    `;
    return user;
  }
}
