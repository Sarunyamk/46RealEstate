import { Module } from "@nestjs/common";
import { AppConfigModule } from "./platform/config/app-config.module.js";
import { DatabaseModule } from "./platform/database/database.module.js";
import { HealthController } from "./platform/health/health.controller.js";

@Module({
  imports: [AppConfigModule, DatabaseModule],
  controllers: [HealthController],
})
export class AppModule {}
