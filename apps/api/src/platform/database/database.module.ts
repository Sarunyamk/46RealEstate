import { Injectable, Module } from "@nestjs/common";
import type { OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { AppConfigService } from "../config/app-config.service.js";

@Injectable()
export class Database implements OnModuleDestroy {
  private readonly client?: PrismaClient;

  constructor(config: AppConfigService) {
    if (config.databaseUrl) {
      this.client = new PrismaClient({
        adapter: new PrismaPg({
          connectionString: config.databaseUrl,
          connectionTimeoutMillis: 1500,
          statement_timeout: 1500,
          query_timeout: 2000,
        }),
      });
    }
  }

  async isReady() {
    if (!this.client) return false;
    try {
      await this.client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }
}

@Module({ providers: [Database], exports: [Database] })
export class DatabaseModule {}
