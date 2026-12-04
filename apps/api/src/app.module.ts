import { Module } from "@nestjs/common";
import { AuthModule } from "./modules/auth/auth.module.js";
import { UserModule } from "./modules/user/user.module.js";
import { AppConfigModule } from "./platform/config/app-config.module.js";
import { PrismaModule } from "./platform/database/prisma.module.js";
import { HealthModule } from "./platform/health/health.module.js";

@Module({
  imports: [AppConfigModule, PrismaModule, HealthModule, AuthModule, UserModule],
})
export class AppModule {}
