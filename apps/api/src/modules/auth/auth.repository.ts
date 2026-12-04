import { Injectable } from "@nestjs/common";
import { PrismaService } from "#api/platform/database/prisma.service";
import type {
  AuthRepositoryPort,
  LoginSessionWrite,
} from "./interfaces/auth-repository.interface.js";

@Injectable()
export class AuthRepository implements AuthRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findAccount(email: string) {
    const account = await this.prisma.client.internalUser.findUnique({
      where: { email },
      select: { id: true, status: true, passwordHash: true },
    });
    if (!account) return null;
    return {
      id: account.id,
      isActive: account.status === "ACTIVE",
      passwordHash: account.passwordHash,
    };
  }

  createSession(input: LoginSessionWrite): Promise<boolean> {
    return this.prisma.client.$transaction(
      async (tx) => {
        // Recheck credentials under a row lock after verification outside the transaction.
        const [account] = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM internal_users
        WHERE id = ${input.userId}::uuid AND status = 'ACTIVE'
          AND password_hash = ${input.expectedPasswordHash}
        FOR UPDATE
      `;
        if (!account) return false;

        if (input.replacementPasswordHash !== undefined) {
          await tx.internalUser.update({
            where: { id: account.id },
            data: { passwordHash: input.replacementPasswordHash },
          });
        }
        if (input.previousDigest !== undefined) {
          await tx.session.updateMany({
            where: { userId: account.id, tokenDigest: input.previousDigest, revokedAt: null },
            data: { revokedAt: input.createdAt },
          });
        }
        await tx.session.create({
          data: {
            userId: account.id,
            tokenDigest: input.digest,
            createdAt: input.createdAt,
            expiresAt: input.expiresAt,
          },
          select: { id: true },
        });
        return true;
      },
      { isolationLevel: "ReadCommitted" },
    );
  }

  findSession(tokenDigest: Uint8Array<ArrayBuffer>, now: Date) {
    return this.prisma.client.session.findUnique({
      where: { tokenDigest, revokedAt: null, expiresAt: { gt: now }, user: { status: "ACTIVE" } },
      select: { id: true, userId: true, expiresAt: true },
    });
  }

  async revokeSession(tokenDigest: Uint8Array<ArrayBuffer>, now: Date) {
    await this.prisma.client.session.updateMany({
      where: { tokenDigest, revokedAt: null },
      data: { revokedAt: now },
    });
  }
}
