import { Injectable } from "@nestjs/common";
import type { OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "#api/generated/prisma/client";
import { AppConfigService } from "#api/platform/config/app-config.service";

@Injectable()
export class PrismaService implements OnModuleDestroy {
  private readonly prisma?: PrismaClient;

  constructor(config: AppConfigService) {
    if (config.databaseUrl) {
      this.prisma = new PrismaClient({
        adapter: new PrismaPg({
          connectionString: config.databaseUrl,
          connectionTimeoutMillis: 1500,
          statement_timeout: 1500,
          query_timeout: 2000,
        }),
      });
    }
  }

  get client(): PrismaClient {
    if (!this.prisma) throw new Error("Database connection is not configured");
    return this.prisma;
  }

  async onModuleDestroy() {
    await this.prisma?.$disconnect();
  }
}
