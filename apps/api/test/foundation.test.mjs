import { afterEach, expect, test } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { createOpenApiDocument } from "../dist/bootstrap/configure-openapi.js";
import { readApiConfig } from "../dist/platform/config/api-config.js";

let app;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

async function start(databaseUrl) {
  app = await createApi(readApiConfig({ APP_ENV: "test", DATABASE_URL: databaseUrl }));
  await app.listen(0, "127.0.0.1");
  return app.getUrl();
}

test("rejects unsafe configuration without exposing its values", () => {
  expect(() => readApiConfig({ DATABASE_URL: "invalid-secret" })).toThrow(
    "Invalid API configuration: DATABASE_URL",
  );
  expect(() => readApiConfig({ APP_ENV: "production" })).toThrow("DATABASE_URL is required");
});

test("HTTP liveness, readiness failure, correlation and generated contract", async () => {
  const base = await start();
  const live = await fetch(base + "/health/live");
  expect(live.status).toBe(200);
  expect(await live.json()).toEqual({ status: "ok" });
  const unavailable = await fetch(base + "/health/ready");
  expect(unavailable.status).toBe(503);
  expect(unavailable.headers.get("content-type")).toBe("application/problem+json");
  expect(await unavailable.json()).toEqual({
    type: "about:blank",
    title: "Service Unavailable",
    status: 503,
    code: "UNAVAILABLE",
    correlationId: unavailable.headers.get("x-correlation-id"),
  });
  expect((await fetch(base + "/docs")).status).toBe(404);
  expect(createOpenApiDocument(app).paths["/health/live"].get.operationId).toBe("getLiveness");
});

test.skipIf(!process.env.TEST_DATABASE_URL)(
  "readiness queries native PostgreSQL through Prisma",
  async () => {
    const base = await start(process.env.TEST_DATABASE_URL);
    const response = await fetch(base + "/health/ready");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ready" });
  },
);
