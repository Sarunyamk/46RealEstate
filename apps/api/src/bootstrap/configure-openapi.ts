import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

export function createOpenApiDocument(app: INestApplication) {
  const configuration = new DocumentBuilder()
    .setTitle("46 Real Estate API")
    .setVersion("1.0.0")
    .build();
  return SwaggerModule.createDocument(app, configuration, {
    operationIdFactory: (_controller, method) => method,
  });
}
