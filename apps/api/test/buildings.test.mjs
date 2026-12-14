import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertyCatalogService } from "../dist/modules/property-catalog/property-catalog.service.js";
import { BUILDING_CODE_GENERATOR } from "../dist/modules/property-catalog/interfaces/building-code-generator.interface.js";
import {
  CATALOG_CODE_ATTEMPTS,
  CATALOG_CODE_ALPHABET,
} from "../dist/modules/property-catalog/property-catalog.constants.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

describe.skipIf(!process.env.TEST_DATABASE_URL)("Building Catalog HTTP", () => {
  let app, db, auth, catalog, codes, base, hash, project;
  const actors = {},
    tokens = {},
    password = "Building HTTP fixture password";
  async function account(key, role = "manager") {
    actors[key] = await db.internalUser.create({
      data: {
        email: randomUUID() + "@example.test",
        displayName: "Demo Building " + key,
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
  async function context(key) {
    return {
      actorId: actors[key].id,
      actorSessionId: (await auth.getSession(tokens[key])).id,
      correlationId: randomUUID(),
    };
  }
  async function createProject() {
    const result = await catalog.createProject({
      nameTh: "โครงการทดสอบอาคาร",
      nameEn: "Demo Building Project",
      ...(await context("admin")),
    });
    expect(result.status).toBe("created");
    return result.record;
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
    codes = app.get(BUILDING_CODE_GENERATOR);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    for (const role of ["superadmin", "admin", "manager"]) {
      const row = await ensureInternalRole(db, role);
      await db.roleCapability.createMany({
        data: [{ roleId: row.id, capabilityKey: "property.catalog.manage" }],
        skipDuplicates: true,
      });
    }
    for (const role of ["superadmin", "admin", "manager", "agent"]) await account(role, role);
    await account("denied");
    await grant("denied", "DENY");
    await grant("agent", "ALLOW");
    await account("other", "building-other-" + randomUUID());
    await grant("other", "ALLOW");
    await grant("manager", "DENY", "property.schema.manage");
    project = await createProject();
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    vi.unstubAllEnvs();
  });
  const body = (extra = {}) => ({ nameTh: " อาคารทดสอบ ", nameEn: " Demo Building ", ...extra });
  function request(key, input, query = "", path = "/api/v1/admin/buildings") {
    return fetch(base + path + query, {
      method: input === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
  }
  const choices = (key, query = "") =>
    request(key, undefined, query, "/api/v1/admin/buildings/project-choices");

  test("creates standalone and linked Buildings for approved roles with BL codes, server attribution and atomic audit", async () => {
    for (const key of ["superadmin", "admin", "manager"]) {
      const response = await request(
        key,
        body(
          key === "admin"
            ? { projectId: project.id.toUpperCase() }
            : key === "manager"
              ? { projectId: null }
              : {},
        ),
      );
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const row = await response.json();
      expect(row).toMatchObject({
        nameTh: "อาคารทดสอบ",
        nameEn: "Demo Building",
        createdById: actors[key].id,
        createdByName: actors[key].displayName,
      });
      expect(row.buildingCode).toMatch(/^BL-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
      expect(Object.keys(row).sort()).toEqual(
        [
          "id",
          "buildingCode",
          "nameTh",
          "nameEn",
          "project",
          "createdById",
          "createdByName",
          "createdAt",
          "updatedAt",
        ].sort(),
      );
      expect(row.project).toEqual(
        key === "admin"
          ? {
              id: project.id,
              projectCode: project.projectCode,
              nameTh: project.nameTh,
              nameEn: project.nameEn,
              archived: false,
            }
          : null,
      );
      const stored = await db.building.findUniqueOrThrow({ where: { id: row.id } });
      expect(stored.createdAt.toISOString()).toBe(row.createdAt);
      expect(stored.updatedAt.toISOString()).toBe(row.updatedAt);
      expect(stored.archivedAt).toBeNull();
      const events = await db.auditEvent.findMany({
        where: { targetId: row.id, action: "building.created" },
      });
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        actorId: actors[key].id,
        actorRoleKey: key,
        capabilityKey: "property.catalog.manage",
        correlationId: response.headers.get("x-correlation-id"),
        result: "SUCCEEDED",
        safeChanges: { buildingCode: row.buildingCode, projectId: row.project?.id ?? null },
      });
      expect(await db.property.count({ where: { createdById: actors[key].id } })).toBe(0);
    }
    expect((await request("manager", undefined, "", "/api/v1/admin/property-types")).status).toBe(
      403,
    );
    expect((await choices("manager")).status).toBe(200);
  });

  test("rejects incomplete bilingual input, malformed Project IDs and forged metadata before persistence", async () => {
    const before = await db.building.count({ where: { createdById: actors.admin.id } });
    for (const input of [
      { nameTh: "ไทย" },
      { nameEn: "English" },
      body({ nameTh: " " }),
      body({ nameEn: "x".repeat(161) }),
      body({ nameTh: 2 }),
      body({ projectId: "bad" }),
      body({ projectId: 0 }),
      body({ buildingCode: "BL-23456789" }),
      body({ createdById: actors.agent.id }),
      body({ status: "PUBLISHED" }),
      body({ archivedAt: new Date().toISOString() }),
      body({ project: { id: project.id } }),
    ])
      expect((await request("admin", input)).status).toBe(400);
    for (const [type, payload, status] of [
      ["text/plain", "{}", 415],
      ["application/json", "{", 400],
    ])
      expect(
        (
          await fetch(base + "/api/v1/admin/buildings", {
            method: "POST",
            headers: { authorization: "Bearer " + tokens.admin, "content-type": type },
            body: payload,
          })
        ).status,
      ).toBe(status);
    expect(await db.building.count({ where: { createdById: actors.admin.id } })).toBe(before);
    await expect(
      catalog.createBuilding({
        ...body(),
        ...(await context("admin")),
        buildingCode: "BL-23456789",
      }),
    ).resolves.toMatchObject({ status: "invalid-input" });
  });

  test("checks authorization before revealing referenced Projects and denies wrong direct sessions", async () => {
    for (const [key, status] of [
      [undefined, 401],
      ["agent", 403],
      ["denied", 403],
      ["other", 403],
    ])
      for (const response of [
        await request(key, body({ projectId: randomUUID() })),
        await request(key),
        await choices(key),
      ]) {
        expect(response.status).toBe(status);
        expect(await response.text()).not.toContain('"items"');
      }
    const admin = await context("admin"),
      manager = await context("manager");
    await expect(
      catalog.createBuilding({ ...body(), ...admin, actorSessionId: manager.actorSessionId }),
    ).resolves.toMatchObject({ status: "invalid-session" });
    for (const method of ["listBuildings", "projectChoices"])
      await expect(
        catalog[method](
          { ...admin, actorSessionId: manager.actorSessionId },
          { page: 1, pageSize: 25 },
        ),
      ).resolves.toMatchObject({ status: "invalid-session" });
    expect(
      await db.building.count({
        where: { createdById: { in: [actors.agent.id, actors.denied.id, actors.other.id] } },
      }),
    ).toBe(0);
  });

  test("rejects missing or archived Projects but keeps existing reference names and lifecycle readable", async () => {
    expect((await request("admin", body({ projectId: randomUUID() }))).status).toBe(404);
    const own = await createProject();
    const row = await (await request("manager", body({ projectId: own.id }))).json();
    expect(row.id).toBeTruthy();
    await db.project.update({
      where: { id: own.id },
      data: { nameTh: "โครงการเก็บประวัติ", nameEn: "Demo retained Project", archivedAt: new Date() },
    });
    expect((await request("admin", body({ projectId: own.id }))).status).toBe(409);
    const list = await (await request("manager", undefined, "?pageSize=100")).json();
    expect(list.items.find((item) => item.id === row.id).project).toEqual({
      id: own.id,
      projectCode: own.projectCode,
      nameTh: "โครงการเก็บประวัติ",
      nameEn: "Demo retained Project",
      archived: true,
    });
    expect((await db.building.findUniqueOrThrow({ where: { id: row.id } })).archivedAt).toBeNull();
    const options = await (await choices("manager", "?pageSize=100")).json();
    expect(options.items.some((item) => item.id === own.id)).toBe(false);
    expect(
      options.items.every(
        (item) => Object.keys(item).sort().join(",") === "id,nameEn,nameTh,projectCode",
      ),
    ).toBe(true);
  });

  test("bounds code retries including archived reservations without extra audits", async () => {
    const first = await (await request("admin", body())).json();
    await db.building.update({ where: { id: first.id }, data: { archivedAt: new Date() } });
    const original = codes.next.bind(codes);
    const spy = vi
      .spyOn(codes, "next")
      .mockReturnValueOnce(first.buildingCode)
      .mockImplementation(original);
    try {
      const response = await request("admin", body());
      expect(response.status).toBe(201);
      expect(spy).toHaveBeenCalledTimes(2);
      const row = await response.json();
      expect(row.buildingCode).not.toBe(first.buildingCode);
      expect(
        await db.auditEvent.count({ where: { action: "building.created", targetId: row.id } }),
      ).toBe(1);
      const marker = "Demo exhausted " + randomUUID();
      spy.mockReset().mockReturnValue(first.buildingCode);
      expect((await request("admin", body({ nameEn: marker }))).status).toBe(503);
      expect(spy).toHaveBeenCalledTimes(CATALOG_CODE_ATTEMPTS);
      expect(await db.building.count({ where: { nameEn: marker } })).toBe(0);
      expect(
        await db.auditEvent.count({ where: { action: "building.created", targetId: first.id } }),
      ).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });

  test("rolls back Building and association if Audit persistence fails", async () => {
    const marker = "Demo rollback " + randomUUID();
    await expect(
      catalog.createBuilding({
        ...body({ nameEn: marker, projectId: project.id }),
        ...(await context("admin")),
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.building.count({ where: { nameEn: marker } })).toBe(0);
    expect((await request("admin", body({ nameEn: marker, projectId: project.id }))).status).toBe(
      201,
    );
  });

  test("paginates active Buildings and private Project choices with stable ties and current creator names", async () => {
    const fixtures = await db.building.createManyAndReturn({
      data: Array.from({ length: 22 }, (_, i) => ({
        buildingCode: "BL-2222222" + CATALOG_CODE_ALPHABET[i],
        nameTh: "อาคารทดสอบแบ่งหน้า",
        nameEn: "Demo Building page " + i,
        createdById: actors.admin.id,
        createdAt: new Date("2200-01-01"),
        updatedAt: new Date("2200-01-01"),
      })),
    });
    const hidden = await db.building.findFirstOrThrow({
      where: { nameEn: "Demo Building page 0", createdById: actors.admin.id },
    });
    await db.building.update({ where: { id: hidden.id }, data: { archivedAt: new Date() } });
    await db.internalUser.update({
      where: { id: actors.admin.id },
      data: { displayName: "Demo current Building creator" },
    });
    const byIdDescending = (a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
    const expected = fixtures
      .filter((row) => row.id !== hidden.id)
      .sort(byIdDescending)
      .slice(10, 20);
    const response = await request("admin", undefined, "?page=2&pageSize=10");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const page = await response.json();
    expect(page.items.map((item) => item.id)).toEqual(expected.map((item) => item.id));
    expect(page.totalItems).toBeGreaterThanOrEqual(21);
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 10));
    const all = await (await request("admin", undefined, "?pageSize=100")).json();
    expect(all.items.some((item) => item.id === hidden.id)).toBe(false);
    expect(
      all.items
        .filter((item) => item.createdById === actors.admin.id)
        .every((item) => item.createdByName === "Demo current Building creator"),
    ).toBe(true);
    // Own a complete future-dated page; parallel Project suites may add current rows.
    const projectFixtures = await db.project.createManyAndReturn({
      data: Array.from({ length: 21 }, (_, i) => ({
        projectCode: "PJ-3333333" + CATALOG_CODE_ALPHABET[i],
        nameTh: "โครงการทดสอบตัวเลือก",
        nameEn: "Demo Building choices " + i,
        createdById: actors.admin.id,
        createdAt: new Date("2200-01-01"),
        updatedAt: new Date("2200-01-01"),
      })),
    });
    const optionsResponse = await choices("admin", "?pageSize=10&page=2");
    expect(optionsResponse.status).toBe(200);
    expect(optionsResponse.headers.get("cache-control")).toBe("no-store");
    const options = await optionsResponse.json();
    expect(options.items.map((item) => item.id)).toEqual(
      projectFixtures
        .sort(byIdDescending)
        .slice(10, 20)
        .map((item) => item.id),
    );
    for (const query of [
      "?page=0",
      "?page=1001",
      "?pageSize=11",
      "?page=1&page=2",
      "?projectId=" + project.id,
      "?page=1e2",
    ]) {
      expect((await request("admin", undefined, query)).status).toBe(400);
      expect((await choices("admin", query)).status).toBe(400);
    }
    for (const method of ["listBuildings", "projectChoices"])
      await expect(
        catalog[method](await context("admin"), { page: 0, pageSize: 25 }),
      ).resolves.toMatchObject({ status: "invalid-input" });
    for (const path of ["/buildings", "/api/buildings", "/api/v1/buildings"])
      expect((await fetch(base + path)).status).toBe(404);
  });

  test("rechecks role/grant/revocation/expiry/disabled state after guard on all endpoints", async () => {
    const original = auth.getSession.bind(auth);
    for (const mode of ["create", "list", "choices"])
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
          expect(
            (
              await (mode === "choices"
                ? choices(key)
                : request(key, mode === "create" ? body() : undefined))
            ).status,
          ).toBe(["role", "grant"].includes(change) ? 403 : 401);
        } finally {
          spy.mockRestore();
        }
        expect(await db.building.count({ where: { createdById: actors[key].id } })).toBe(0);
      }
  }, 15000);

  test("waits for concurrent Project archive and rejects the now-ineligible assignment", async () => {
    const own = await createProject();
    let locked, release;
    const ready = new Promise((resolve) => (locked = resolve)),
      gate = new Promise((resolve) => (release = resolve));
    const archive = db.$transaction(async (tx) => {
      await tx.project.update({ where: { id: own.id }, data: { archivedAt: new Date() } });
      locked();
      await gate;
    });
    let pending;
    try {
      await ready;
      let settled = false;
      pending = request("manager", body({ projectId: own.id })).then((response) => {
        settled = true;
        return response;
      });
      await setTimeout(150);
      expect(settled).toBe(false);
      release();
      await archive;
      expect((await pending).status).toBe(409);
      expect(await db.building.count({ where: { projectId: own.id } })).toBe(0);
    } finally {
      release();
      await archive;
      await pending;
    }
  });
});
