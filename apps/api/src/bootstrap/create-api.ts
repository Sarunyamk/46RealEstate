import "reflect-metadata";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import {
  ConsoleLogger,
  Global,
  Module,
  StandardSchemaSerializerInterceptor,
  StandardSchemaValidationPipe,
} from "@nestjs/common";
import { NestFactory, Reflector } from "@nestjs/core";
import { API_CONFIG } from "../platform/config/api-config.js";
import type { ApiConfig } from "../platform/config/api-config.js";
import { DatabaseModule } from "../platform/database/database.module.js";
import { ProblemDetailsFilter } from "../platform/errors/problem-details.filter.js";
import { HealthController } from "../platform/health/health.controller.js";

export async function createApi(config: ApiConfig) {
  @Global()
  @Module({ providers: [{ provide: API_CONFIG, useValue: config }], exports: [API_CONFIG] })
  class ApiConfigModule {}

  @Module({ imports: [ApiConfigModule, DatabaseModule], controllers: [HealthController] })
  class AppModule {}

  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({ json: true }),
    abortOnError: false,
  });
  app.getHttpAdapter().getInstance().disable("x-powered-by");
  app.use((_request: IncomingMessage, response: ServerResponse, next: () => void) => {
    response.setHeader("x-correlation-id", randomUUID());
    response.setHeader("x-content-type-options", "nosniff");
    response.setHeader("cache-control", "no-store");
    next();
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.useGlobalInterceptors(new StandardSchemaSerializerInterceptor(app.get(Reflector)));
  return app;
}
