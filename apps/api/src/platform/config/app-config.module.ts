import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { apiConfig } from "./api-config.js";
import { AppConfigService } from "./app-config.service.js";

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      ignoreEnvFile: true,
      skipProcessEnv: true,
      load: [apiConfig],
    }),
  ],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
