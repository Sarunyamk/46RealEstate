import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../platform/database/prisma.service.js";
import type {
  InvitationAcceptance,
  UserRepositoryPort,
} from "./interfaces/user-repository.interface.js";

@Injectable()
export class UserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  findInvitedUser(tokenDigest: Uint8Array<ArrayBuffer>, now: Date) {
    return this.prisma.client.identityToken.findUnique({
      where: {
        tokenDigest,
        purpose: "INVITATION",
        consumedAt: null,
        revokedAt: null,
        expiresAt: { gt: now },
        user: { status: "INVITED" },
      },
      select: { userId: true },
    });
  }

  acceptInvitation({ userId, tokenDigest, passwordHash, correlationId }: InvitationAcceptance) {
    return this.prisma.client.$transaction(
      async (tx) => {
        // Lock the user first, then recheck the token after hashing outside the transaction.
        const [user] = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM internal_users
          WHERE id = ${userId}::uuid AND status = 'INVITED'
          FOR UPDATE
        `;
        if (!user) return false;

        const now = new Date();
        const consumed = await tx.identityToken.updateMany({
          where: {
            tokenDigest,
            userId: user.id,
            purpose: "INVITATION",
            consumedAt: null,
            revokedAt: null,
            expiresAt: { gt: now },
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
}
