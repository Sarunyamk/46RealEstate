import { writeFile } from "node:fs/promises";
import { createApi } from "#api/bootstrap/create-api";
import { createOpenApiDocument } from "#api/bootstrap/configure-openapi";
// This script runs in its own process and never needs a live database.
process.env.APP_ENV = "test";
delete process.env.DATABASE_URL;
const app = await createApi();
try {
  await app.init();
  const output = process.env.OPENAPI_OUTPUT ?? new URL("../openapi.json", import.meta.url);
  await writeFile(output, JSON.stringify(createOpenApiDocument(app), null, 2) + "\n");
} finally {
  await app.close();
}
