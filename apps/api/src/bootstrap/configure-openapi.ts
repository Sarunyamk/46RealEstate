import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { BACK_OFFICE_SESSION_SCHEME } from "../platform/openapi/openapi.constants.js";

export function createOpenApiDocument(app: INestApplication) {
  const configuration = new DocumentBuilder()
    .setTitle("46 Real Estate API")
    .setVersion("1.0.0")
    .addBearerAuth({ type: "http", scheme: "bearer" }, BACK_OFFICE_SESSION_SCHEME)
    .build();
  return SwaggerModule.createDocument(app, configuration, {
    operationIdFactory: (_controller, method) => method,
  });
}
