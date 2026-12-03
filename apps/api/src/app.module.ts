import { Module } from "@nestjs/common";
import { AppConfigModule } from "./platform/config/app-config.module.js";
import { HealthModule } from "./platform/health/health.module.js";

@Module({
  imports: [AppConfigModule, HealthModule],
})
export class AppModule {}
