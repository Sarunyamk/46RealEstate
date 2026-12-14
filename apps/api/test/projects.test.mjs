import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertyCatalogService } from "../dist/modules/property-catalog/property-catalog.service.js";
import { PROJECT_CODE_GENERATOR } from "../dist/modules/property-catalog/interfaces/project-code-generator.interface.js";
import { CATALOG_CODE_ATTEMPTS } from "../dist/modules/property-catalog/property-catalog.constants.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

describe.skipIf(!process.env.TEST_DATABASE_URL)("Project Catalog HTTP", () => {
  let app, db, auth, catalog, codes, base, hash;
  const actors = {},
    tokens = {},
    password = "Project HTTP fixture password";
  async function account(key, role = "manager") {
    actors[key] = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Project " + key,
        roleId: (await ensureInternalRole(db, role)).id,
        status: "ACTIVE",
        passwordHash: hash,
      },
    });
    tokens[key] = (await auth.login({ email: actors[key].email, password })).token;
  }
  async function grant(key, effect, capabilityKey = "property.catalog.manage") {
    await db.userGrant.upsert({
      where: { userId_capabilityKey: { userId: actors[key].id, capabilityKey } },
      create: { userId: actors[key].id, capabilityKey, effect },
      update: { effect },
    });
  }
  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    base = await app.getUrl();
    db = app.get(PrismaService).client;
    auth = app.get(AuthService);
    catalog = app.get(PropertyCatalogService);
    codes = app.get(PROJECT_CODE_GENERATOR);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    for (const role of ["superadmin", "admin", "manager"]) {
      const record = await ensureInternalRole(db, role);
      await db.roleCapability.upsert({
        where: {
          roleId_capabilityKey: { roleId: record.id, capabilityKey: "property.catalog.manage" },
        },
        create: { roleId: record.id, capabilityKey: "property.catalog.manage" },
        update: {},
      });
    }
    for (const role of ["superadmin", "admin", "manager", "agent"]) await account(role, role);
    await account("denied");
    await grant("denied", "DENY");
    await grant("agent", "ALLOW");
    await account("other", "project-other-" + randomUUID());
    await grant("other", "ALLOW");
    await grant("manager", "DENY", "property.schema.manage");
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    vi.unstubAllEnvs();
  });
  const body = (extra = {}) => ({ nameTh: " โครงการทดสอบ ", nameEn: " Demo Project ", ...extra });
  function request(key, input, query = "") {
    return fetch(base + "/api/v1/admin/projects" + query, {
      method: input === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
  }
  async function context(key) {
    return {
      actorId: actors[key].id,
      actorSessionId: (await auth.getSession(tokens[key])).id,
      correlationId: randomUUID(),
    };
  }

  test("creates bilingual context for eligible roles with server identity, safe projection and atomic audit", async () => {
    for (const key of ["superadmin", "admin", "manager"]) {
      const response = await request(key, body());
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const row = await response.json();
      expect(row).toMatchObject({
        nameTh: "โครงการทดสอบ",
        nameEn: "Demo Project",
        createdById: actors[key].id,
        createdByName: actors[key].displayName,
      });
      expect(row.projectCode).toMatch(/^PJ-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
      expect(Object.keys(row).sort()).toEqual(
        [
          "id",
          "projectCode",
          "nameTh",
          "nameEn",
          "createdById",
          "createdByName",
          "createdAt",
          "updatedAt",
        ].sort(),
      );
      const stored = await db.project.findUniqueOrThrow({ where: { id: row.id } });
      expect(row.createdAt).toBe(stored.createdAt.toISOString());
      expect(row.updatedAt).toBe(stored.updatedAt.toISOString());
      expect(stored.archivedAt).toBeNull();
      const audits = await db.auditEvent.findMany({
        where: { targetId: row.id, action: "project.created" },
      });
      expect(audits).toHaveLength(1);
      expect(audits[0]).toMatchObject({
        actorId: actors[key].id,
        actorRoleKey: key,
        capabilityKey: "property.catalog.manage",
        result: "SUCCEEDED",
        correlationId: response.headers.get("x-correlation-id"),
        safeChanges: { projectCode: row.projectCode },
      });
      expect(await db.property.count({ where: { createdById: actors[key].id } })).toBe(0);
    }
    expect(
      (
        await fetch(base + "/api/v1/admin/property-types", {
          headers: { authorization: "Bearer " + tokens.manager },
        })
      ).status,
    ).toBe(403);
    expect((await request("manager")).status).toBe(200);
  });

  test("rejects incomplete bilingual names, unknown fields and malformed transport before persistence", async () => {
    const before = await db.project.count({ where: { createdById: actors.admin.id } });
    for (const input of [
      { nameTh: "ไทย" },
      { nameEn: "English" },
      body({ nameTh: " " }),
      body({ nameEn: " " }),
      body({ nameEn: "x".repeat(161) }),
      body({ nameTh: 123 }),
      body({ projectCode: "PJ-23456789" }),
      body({ createdById: actors.agent.id }),
      body({ archivedAt: new Date().toISOString() }),
      body({ projectId: randomUUID() }),
      body({ status: "PUBLISHED" }),
    ])
      expect((await request("admin", input)).status).toBe(400);
    expect(
      (
        await fetch(base + "/api/v1/admin/projects", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "text/plain" },
          body: "{}",
        })
      ).status,
    ).toBe(415);
    expect(
      (
        await fetch(base + "/api/v1/admin/projects", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "application/json" },
          body: "{",
        })
      ).status,
    ).toBe(400);
    expect(await db.project.count({ where: { createdById: actors.admin.id } })).toBe(before);
    await expect(
      catalog.createProject({ ...body(), ...(await context("admin")), projectCode: "PJ-23456789" }),
    ).resolves.toMatchObject({ status: "invalid-input" });
  });

  test("enforces Nest authorization for Agent/custom ALLOW, Catalog DENY and missing sessions", async () => {
    for (const [key, status] of [
      [undefined, 401],
      ["agent", 403],
      ["other", 403],
      ["denied", 403],
    ]) {
      for (const response of [await request(key), await request(key, body())]) {
        expect(response.status).toBe(status);
        expect(await response.text()).not.toContain('"items"');
      }
    }
    const admin = await context("admin"),
      manager = await context("manager");
    await expect(
      catalog.createProject({ ...body(), ...admin, actorSessionId: manager.actorSessionId }),
    ).resolves.toMatchObject({ status: "invalid-session" });
    await expect(
      catalog.listProjects(
        { ...admin, actorSessionId: manager.actorSessionId },
        { page: 1, pageSize: 25 },
      ),
    ).resolves.toMatchObject({ status: "invalid-session" });
    expect(
      await db.project.count({
        where: { createdById: { in: [actors.agent.id, actors.other.id, actors.denied.id] } },
      }),
    ).toBe(0);
  });

  test("retries reserved codes with a bound and preserves audit cardinality", async () => {
    const first = await (await request("admin", body())).json();
    await db.project.update({ where: { id: first.id }, data: { archivedAt: new Date() } });
    const original = codes.next.bind(codes);
    const spy = vi
      .spyOn(codes, "next")
      .mockReturnValueOnce(first.projectCode)
      .mockImplementation(original);
    try {
      const created = await request("admin", body());
      expect(created.status).toBe(201);
      expect(spy).toHaveBeenCalledTimes(2);
      const row = await created.json();
      expect(row.projectCode).not.toBe(first.projectCode);
      expect(
        await db.auditEvent.count({ where: { targetId: row.id, action: "project.created" } }),
      ).toBe(1);
      const marker = "Demo exhausted " + randomUUID();
      spy.mockReset().mockReturnValue(first.projectCode);
      expect((await request("admin", body({ nameEn: marker }))).status).toBe(503);
      expect(spy).toHaveBeenCalledTimes(CATALOG_CODE_ATTEMPTS);
      expect(await db.project.count({ where: { nameEn: marker } })).toBe(0);
      expect(
        await db.auditEvent.count({ where: { targetId: first.id, action: "project.created" } }),
      ).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });

  test("rolls back Project when audit fails and allows a later independent attempt", async () => {
    const marker = "Demo rollback " + randomUUID();
    await expect(
      catalog.createProject({
        ...body({ nameEn: marker }),
        ...(await context("admin")),
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.project.count({ where: { nameEn: marker } })).toBe(0);
    expect((await request("admin", body({ nameEn: marker }))).status).toBe(201);
  });

  test("returns stable bounded active pages and current creator names without public routes", async () => {
    await db.project.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({
        projectCode: "PJ-" + ("2222222" + "23456789ABCD"[i]),
        nameTh: "โครงการทดสอบแบ่งหน้า",
        nameEn: "Demo paging " + i,
        createdById: actors.admin.id,
        createdAt: new Date("2100-01-01"),
        updatedAt: new Date("2100-01-01"),
      })),
    });
    const hidden = await db.project.findFirstOrThrow({
      where: { createdById: actors.admin.id, nameEn: "Demo paging 0" },
    });
    await db.project.update({ where: { id: hidden.id }, data: { archivedAt: new Date() } });
    await db.internalUser.update({
      where: { id: actors.admin.id },
      data: { displayName: "Demo current Project creator" },
    });
    const expected = await db.project.findMany({
      where: { archivedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: 10,
      take: 10,
    });
    const response = await request("admin", undefined, "?page=2&pageSize=10");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const page = await response.json();
    expect(page.items.map((r) => r.id)).toEqual(expected.map((r) => r.id));
    expect(page.totalItems).toBe(await db.project.count({ where: { archivedAt: null } }));
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 10));
    const all = await (await request("admin", undefined, "?pageSize=100")).json();
    expect(all.items.some((r) => r.id === hidden.id)).toBe(false);
    expect(
      all.items
        .filter((r) => r.createdById === actors.admin.id)
        .every((r) => r.createdByName === "Demo current Project creator"),
    ).toBe(true);
    expect(
      (await (await request("admin", undefined, "?page=1000&pageSize=10")).json()).items,
    ).toEqual([]);
    for (const query of [
      "?page=0",
      "?page=1001",
      "?pageSize=11",
      "?page=1&page=2",
      "?search=Demo",
      "?page=1e2",
    ])
      expect((await request("admin", undefined, query)).status).toBe(400);
    await expect(
      catalog.listProjects(await context("admin"), { page: 0, pageSize: 25 }),
    ).resolves.toMatchObject({ status: "invalid-input" });
    for (const path of ["/projects", "/api/projects", "/api/v1/projects"])
      expect((await fetch(base + path)).status).toBe(404);
  });

  test("rechecks role, grant and session state after guard for both write and read", async () => {
    const original = auth.getSession.bind(auth);
    for (const mode of ["create", "list"])
      for (const change of ["role", "grant", "revocation", "expiry", "disabled"]) {
        const key = mode + change;
        await account(key);
        const session = await original(tokens[key]);
        const spy = vi.spyOn(auth, "getSession").mockImplementationOnce(async (token) => {
          const context = await original(token);
          if (change === "role")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { roleId: actors.agent.roleId },
            });
          if (change === "grant") await grant(key, "DENY");
          if (change === "revocation")
            await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
          if (change === "expiry")
            await db.session.update({
              where: { id: session.id },
              data: {
                createdAt: new Date(Date.now() - 10000),
                expiresAt: new Date(Date.now() - 1000),
              },
            });
          if (change === "disabled")
            await db.internalUser.update({
              where: { id: actors[key].id },
              data: { status: "DISABLED" },
            });
          return context;
        });
        try {
          expect((await request(key, mode === "create" ? body() : undefined)).status).toBe(
            ["role", "grant"].includes(change) ? 403 : 401,
          );
        } finally {
          spy.mockRestore();
        }
        expect(await db.project.count({ where: { createdById: actors[key].id } })).toBe(0);
      }
  });
});
