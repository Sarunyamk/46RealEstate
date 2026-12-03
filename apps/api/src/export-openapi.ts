import { writeFile } from "node:fs/promises";
import { createApi } from "./bootstrap/create-api.js";
import { createOpenApiDocument } from "./bootstrap/configure-openapi.js";
import { readApiConfig } from "./platform/config/api-config.js";

const app = await createApi(readApiConfig({ APP_ENV: "test" }));
try {
  await app.init();
  const output = process.env.OPENAPI_OUTPUT ?? new URL("../openapi.json", import.meta.url);
  await writeFile(output, JSON.stringify(createOpenApiDocument(app), null, 2) + "\n");
} finally {
  await app.close();
}
