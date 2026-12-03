import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { ApiConfig } from "./api-config.js";

@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<{ api: ApiConfig }, true>) {}

  get http() {
    const { appEnv, host, port } = this.config.getOrThrow("api", { infer: true });
    return { appEnv, host, port };
  }

  get databaseUrl() {
    return this.config.getOrThrow("api", { infer: true }).databaseUrl;
  }
}
