import { SwaggerModule } from "@nestjs/swagger";
import { createApi } from "./bootstrap/create-api.js";
import { createOpenApiDocument } from "./bootstrap/configure-openapi.js";
import { AppConfigService } from "./platform/config/app-config.service.js";

const app = await createApi();
const config = app.get(AppConfigService).http;
app.enableShutdownHooks();
if (config.appEnv === "development" || config.appEnv === "staging") {
  SwaggerModule.setup("docs", app, () => createOpenApiDocument(app), { raw: ["json"] });
}
await app.listen(config.port, config.host);
