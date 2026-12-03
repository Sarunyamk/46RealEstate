import { SwaggerModule } from "@nestjs/swagger";
import { createApi } from "./bootstrap/create-api.js";
import { createOpenApiDocument } from "./bootstrap/configure-openapi.js";
import { readApiConfig } from "./platform/config/api-config.js";

const config = readApiConfig(process.env);
const app = await createApi(config);
app.enableShutdownHooks();
if (config.appEnv === "development" || config.appEnv === "staging") {
  SwaggerModule.setup("docs", app, () => createOpenApiDocument(app), { raw: ["json"] });
}
await app.listen(config.port, config.host);
