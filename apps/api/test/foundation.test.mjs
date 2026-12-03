import { afterEach, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { createOpenApiDocument } from "../dist/bootstrap/configure-openapi.js";
import { AppConfigService } from "../dist/platform/config/app-config.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";

let app;
afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.unstubAllEnvs();
});

async function start(databaseUrl) {
  vi.stubEnv("APP_ENV", "test");
  vi.stubEnv("DATABASE_URL", databaseUrl);
  app = await createApi();
  await app.listen(0, "127.0.0.1");
  return app.getUrl();
}

test("rejects unsafe configuration during Nest startup without exposing its values", async () => {
  vi.stubEnv("APP_ENV", "test");
  vi.stubEnv("DATABASE_URL", "invalid-secret");
  await expect(createApi()).rejects.toThrow(/^Invalid API configuration: DATABASE_URL$/);

  vi.stubEnv("APP_ENV", "production");
  vi.stubEnv("DATABASE_URL", undefined);
  await expect(createApi()).rejects.toThrow("DATABASE_URL is required");
});

test("injects parsed configuration into the static AppModule", async () => {
  vi.stubEnv("APP_ENV", "test");
  vi.stubEnv("DATABASE_URL", undefined);
  vi.stubEnv("API_PORT", "4100");
  app = await createApi();
  expect(app.get(AppConfigService).http).toMatchObject({ appEnv: "test", port: 4100 });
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
  "readiness queries PostgreSQL and Nest disconnects Prisma on shutdown",
  async () => {
    const base = await start(process.env.TEST_DATABASE_URL);
    const response = await fetch(base + "/health/ready");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ready" });
    const disconnect = vi.spyOn(app.get(PrismaService).client, "$disconnect");
    try {
      await app.close();
      app = undefined;
      expect(disconnect).toHaveBeenCalledTimes(1);
    } finally {
      disconnect.mockRestore();
    }
  },
);
