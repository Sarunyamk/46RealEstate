import { SwaggerModule } from "@nestjs/swagger";
import { createApi } from "#api/bootstrap/create-api";
import { createOpenApiDocument } from "#api/bootstrap/configure-openapi";
import { AppConfigService } from "#api/platform/config/app-config.service";

const app = await createApi();
const config = app.get(AppConfigService).http;
app.enableShutdownHooks();
if (config.appEnv === "development" || config.appEnv === "staging") {
  SwaggerModule.setup("docs", app, () => createOpenApiDocument(app), { raw: ["json"] });
}
await app.listen(config.port, config.host);
