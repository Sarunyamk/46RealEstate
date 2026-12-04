import { Injectable } from "@nestjs/common";
import { PrismaService } from "#api/platform/database/prisma.service";

@Injectable()
export class HealthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async canReachDatabase(): Promise<boolean> {
    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
