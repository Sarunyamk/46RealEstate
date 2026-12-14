import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertyCatalogService } from "../dist/modules/property-catalog/property-catalog.service.js";
import { PROPERTY_CODE_GENERATOR } from "../dist/modules/property-catalog/interfaces/property-code-generator.interface.js";
import { PROPERTY_CODE_ATTEMPTS } from "../dist/modules/property-catalog/property-catalog.constants.js";
import { PropertySchemaService } from "../dist/modules/property-schema/property-schema.service.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const capability = "property.catalog.manage",
  schemaCapability = "property.schema.manage",
  password = "Catalog fixture password for HTTP";
describe.skipIf(!process.env.TEST_DATABASE_URL)("Property Catalog HTTP", () => {
  let app, db, auth, catalog, schema, codes, base, hash, type;
  const actors = {},
    tokens = {};
  async function account(key, role = "manager", status = "ACTIVE") {
    const record = await db.internalUser.create({
      data: {
        displayName: "Catalog " + key,
        email: randomUUID() + "@example.test",
        roleId: (await ensureInternalRole(db, role)).id,
        status,
        passwordHash: status === "INVITED" ? null : hash,
      },
    });
    actors[key] = record;
    if (status === "ACTIVE")
      tokens[key] = (await auth.login({ email: record.email, password })).token;
    return record;
  }
  async function grant(key, effect, permission = capability) {
    return db.userGrant.upsert({
      where: { userId_capabilityKey: { userId: actors[key].id, capabilityKey: permission } },
      create: { userId: actors[key].id, capabilityKey: permission, effect },
      update: { effect },
    });
  }
  async function createType() {
    return db.propertyType.create({
      data: {
        key: "fixture-" + randomUUID(),
        group: "RESIDENTIAL",
        nameTh: "Demo ประเภท Catalog",
        nameEn: "Demo Catalog type",
        createdById: actors.admin.id,
      },
    });
  }
  async function provision() {
    const sql = readFileSync(
      new URL(
        "../prisma/migrations/20261214050000_property_catalog_capability/migration.sql",
        import.meta.url,
      ),
      "utf8",
    );
    await db.$transaction(async (tx) => {
      for (const statement of sql
        .split(";")
        .map((s) => s.trim())
        .filter((s) => s && s !== "BEGIN" && s !== "COMMIT"))
        await tx.$executeRawUnsafe(statement);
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
    schema = app.get(PropertySchemaService);
    codes = app.get(PROPERTY_CODE_GENERATOR);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    for (const role of ["superadmin", "admin", "manager", "agent"])
      await ensureInternalRole(db, role);
    await provision();
    for (const role of ["superadmin", "admin", "manager", "agent"]) await account(role, role);
    await grant("agent", "ALLOW");
    await grant("manager", "DENY", schemaCapability);
    await grant("superadmin", "ALLOW", schemaCapability);
    await account("denied");
    await grant("denied", "DENY");
    await account("other", "catalog-other-" + randomUUID());
    await grant("other", "ALLOW");
    type = await createType();
  });
  afterAll(async () => {
    vi.restoreAllMocks();
    await app?.close();
    vi.unstubAllEnvs();
  });
  const body = (extra = {}) => ({
    internalName: " Demo ทรัพย์รับฝากเดี่ยว ",
    propertyTypeId: type.id,
    ...extra,
  });
  function request(key, input, query = "", path = "/api/v1/admin/properties") {
    return fetch(base + path + query, {
      method: input === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        ...(key ? { authorization: "Bearer " + tokens[key] } : {}),
      },
      ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
  }
  const choices = (key) =>
    request(key, undefined, "", "/api/v1/admin/properties/property-type-choices");
  const actorInput = async (key) => ({
    actorId: actors[key].id,
    actorSessionId: (await auth.getSession(tokens[key])).id,
    correlationId: randomUUID(),
  });

  test("provisions only approved role bundles idempotently while preserving schema and per-user denials", async () => {
    await provision();
    await provision();
    const bundles = await db.roleCapability.findMany({
      where: { capabilityKey: capability },
      select: { role: { select: { key: true } } },
    });
    expect(bundles.map((r) => r.role.key).sort()).toEqual(["admin", "manager", "superadmin"]);
    expect(
      await db.userGrant.findUnique({
        where: { userId_capabilityKey: { userId: actors.denied.id, capabilityKey: capability } },
      }),
    ).toMatchObject({ effect: "DENY" });
    expect((await request("manager", undefined, "", "/api/v1/admin/property-types")).status).toBe(
      403,
    );
    expect((await choices("manager")).status).toBe(200);
    expect((await request("manager", body())).status).toBe(201);
  });

  test("creates minimal standalone drafts for all eligible roles with server codes, timestamps and atomic audit", async () => {
    for (const key of ["superadmin", "admin", "manager"]) {
      const response = await request(key, body());
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const record = await response.json();
      expect(record).toMatchObject({
        internalName: "Demo ทรัพย์รับฝากเดี่ยว",
        areaSqm: null,
        legacyReference: null,
        createdById: actors[key].id,
        createdByName: actors[key].displayName,
        propertyType: { id: type.id, nameTh: type.nameTh, nameEn: type.nameEn, archived: false },
      });
      expect(record.propertyCode).toMatch(/^PR-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/);
      expect(Object.keys(record).sort()).toEqual(
        [
          "id",
          "propertyCode",
          "internalName",
          "propertyType",
          "legacyReference",
          "areaSqm",
          "createdById",
          "createdByName",
          "createdAt",
          "updatedAt",
        ].sort(),
      );
      const stored = await db.property.findUnique({ where: { id: record.id } });
      expect(record.createdAt).toBe(stored.createdAt.toISOString());
      expect(record.updatedAt).toBe(stored.updatedAt.toISOString());
      expect(stored.archivedAt).toBeNull();
      const events = await db.auditEvent.findMany({
        where: { targetId: record.id, action: "property.created" },
      });
      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        actorId: actors[key].id,
        actorRoleKey: key,
        capabilityKey: capability,
        result: "SUCCEEDED",
        correlationId: response.headers.get("x-correlation-id"),
        safeChanges: { propertyCode: record.propertyCode, propertyTypeId: type.id },
      });
      expect(JSON.stringify(events[0].safeChanges)).not.toContain(record.internalName);
    }
  });

  test("stores exact optional values and rejects forged identity, workflow and malformed payloads", async () => {
    const response = await request(
      "admin",
      body({ areaSqm: "123456789012.123456", legacyReference: " OLD-1 " }),
    );
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      areaSqm: "123456789012.123456",
      legacyReference: "OLD-1",
    });
    for (const changes of [
      { propertyCode: "PR-AAAAAAA2" },
      { createdById: actors.agent.id },
      { status: "PUBLISHED" },
      { publishedAt: new Date().toISOString() },
      { internalName: " " },
      { internalName: "x".repeat(161) },
      { propertyTypeId: "bad" },
      { legacyReference: " " },
      ...[0, 1, "0", "-1", "NaN", "Infinity", "1e2", "0.0000001", "1000000000000"].map(
        (areaSqm) => ({ areaSqm }),
      ),
    ]) {
      expect((await request("admin", body(changes))).status, JSON.stringify(changes)).toBe(400);
    }
    expect(
      (
        await fetch(base + "/api/v1/admin/properties", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "text/plain" },
          body: "{}",
        })
      ).status,
    ).toBe(415);
    expect(
      (
        await fetch(base + "/api/v1/admin/properties", {
          method: "POST",
          headers: { authorization: "Bearer " + tokens.admin, "content-type": "application/json" },
          body: "{",
        })
      ).status,
    ).toBe(400);
  });

  test("denies unauthenticated, Agent/custom-role ALLOW and Catalog DENY without disclosing records", async () => {
    for (const [key, status] of [
      [undefined, 401],
      ["agent", 403],
      ["other", 403],
      ["denied", 403],
    ]) {
      for (const response of [
        await request(key, body({ propertyTypeId: randomUUID() })),
        await request(key),
        await choices(key),
      ]) {
        expect(response.status).toBe(status);
        const denied = await response.text();
        expect(denied).not.toContain(type.nameTh);
        expect(denied).not.toContain('"items"');
      }
    }
    expect(
      await db.property.count({
        where: { createdById: { in: [actors.agent.id, actors.other.id, actors.denied.id] } },
      }),
    ).toBe(0);
    const context = await actorInput("admin");
    await expect(
      catalog.createProperty({ ...body(), ...context, propertyCode: "PR-FORGED23" }),
    ).resolves.toMatchObject({ status: "invalid-input" });
    await expect(catalog.listProperties(context, { page: 0, pageSize: 25 })).resolves.toMatchObject(
      { status: "invalid-input" },
    );
  });

  test("validates missing/archived types and keeps historical type names without granting schema access", async () => {
    expect((await request("admin", body({ propertyTypeId: randomUUID() }))).status).toBe(404);
    const ownType = await createType();
    const created = await (
      await request("manager", body({ propertyTypeId: ownType.id.toUpperCase() }))
    ).json();
    expect(created.id).toBeTruthy();
    const result = await schema.archiveType({
      typeId: ownType.id,
      ...(await actorInput("superadmin")),
    });
    expect(result.status).toBe("archived");
    expect((await request("admin", body({ propertyTypeId: ownType.id }))).status).toBe(409);
    const list = await (await request("manager", undefined, "?pageSize=100")).json();
    expect(list.items.find((r) => r.id === created.id).propertyType).toEqual({
      id: ownType.id,
      nameTh: ownType.nameTh,
      nameEn: ownType.nameEn,
      archived: true,
    });
    const optionList = await (
      await request(
        "manager",
        undefined,
        "?pageSize=100",
        "/api/v1/admin/properties/property-type-choices",
      )
    ).json();
    expect(optionList.items.some((t) => t.id === ownType.id)).toBe(false);
    expect(
      optionList.items.every((t) => Object.keys(t).sort().join(",") === "id,nameEn,nameTh"),
    ).toBe(true);
  });

  test("retries reserved-code collisions with a bound and does not write extra audits", async () => {
    const first = await (await request("admin", body())).json();
    await db.property.update({ where: { id: first.id }, data: { archivedAt: new Date() } });
    const original = codes.next.bind(codes);
    const generate = vi
      .spyOn(codes, "next")
      .mockReturnValueOnce(first.propertyCode)
      .mockImplementation(original);
    try {
      const retry = await request("admin", body());
      expect(retry.status).toBe(201);
      const created = await retry.json();
      expect(created.propertyCode).not.toBe(first.propertyCode);
      expect(generate).toHaveBeenCalledTimes(2);
      expect(
        await db.auditEvent.count({ where: { action: "property.created", targetId: created.id } }),
      ).toBe(1);
      const marker = "Demo collision exhaustion " + randomUUID();
      generate.mockReset().mockReturnValue(first.propertyCode);
      expect((await request("admin", body({ internalName: marker }))).status).toBe(503);
      expect(generate).toHaveBeenCalledTimes(PROPERTY_CODE_ATTEMPTS);
      expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
      expect(
        await db.auditEvent.count({ where: { action: "property.created", targetId: first.id } }),
      ).toBe(1);
    } finally {
      generate.mockRestore();
    }
  });

  test("rolls back a created Property when Audit persistence fails", async () => {
    const marker = "Demo rollback " + randomUUID();
    const actor = await actorInput("admin");
    await expect(
      catalog.createProperty({
        ...body({ internalName: marker }),
        ...actor,
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    expect((await request("admin", body({ internalName: marker }))).status).toBe(201);
  });

  test("paginates active roots consistently, keeps legacy codes and excludes archived rows", async () => {
    const rows = await db.property.createManyAndReturn({
      data: Array.from({ length: 12 }, (_, i) => ({
        internalName: "Demo legacy Catalog " + i,
        propertyCode: "TEST-" + randomUUID(),
        createdById: actors.admin.id,
        propertyTypeId: type.id,
        createdAt: new Date("2100-01-01"),
        updatedAt: new Date("2100-01-01"),
      })),
      select: { id: true },
    });
    const hidden = rows[0];
    await db.property.update({ where: { id: hidden.id }, data: { archivedAt: new Date() } });
    const expected = await db.property.findMany({
      where: { archivedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 10,
      skip: 10,
    });
    const response = await request("admin", undefined, "?page=2&pageSize=10");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const page = await response.json();
    expect(page.items.map((r) => r.id)).toEqual(expected.map((r) => r.id));
    expect(page.totalItems).toBe(await db.property.count({ where: { archivedAt: null } }));
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / 10));
    const updatedName = "Demo Catalog current creator name";
    await db.internalUser.update({
      where: { id: actors.admin.id },
      data: { displayName: updatedName },
    });
    const currentNames = await (await request("admin", undefined, "?pageSize=100")).json();
    const attributed = currentNames.items.filter((item) => item.createdById === actors.admin.id);
    expect(attributed.length).toBeGreaterThan(0);
    expect(attributed.every((item) => item.createdByName === updatedName)).toBe(true);
    const last = await (await request("admin", undefined, "?page=1000&pageSize=10")).json();
    expect(last.items).toEqual([]);
    for (const query of [
      "?page=0",
      "?page=1001",
      "?pageSize=11",
      "?pageSize=1000",
      "?page=1&page=2",
      "?search=Demo",
      "?page=1e2",
    ])
      expect((await request("admin", undefined, query)).status).toBe(400);
    for (const path of ["/properties", "/api/properties", "/api/v1/properties"])
      expect((await fetch(base + path)).status).toBe(404);
  });

  test("rechecks role/grant/revocation/expiry after the HTTP guard and blocks wrong direct sessions", async () => {
    const original = auth.getSession.bind(auth);
    for (const change of ["role", "grant", "revocation", "expiry", "disabled"]) {
      const key = "live-" + change;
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
        expect((await request(key, body())).status).toBe(
          ["role", "grant"].includes(change) ? 403 : 401,
        );
      } finally {
        spy.mockRestore();
      }
      expect(await db.property.count({ where: { createdById: actors[key].id } })).toBe(0);
    }
    const admin = await actorInput("admin"),
      manager = await actorInput("manager");
    await expect(
      catalog.createProperty({ ...body(), ...admin, actorSessionId: manager.actorSessionId }),
    ).resolves.toMatchObject({ status: "invalid-session" });
    await expect(
      catalog.listProperties(
        { ...admin, actorSessionId: manager.actorSessionId },
        { page: 1, pageSize: 25 },
      ),
    ).resolves.toMatchObject({ status: "invalid-session" });
  });

  test("serializes creation with a concurrent Property Type archive and preserves the active-type invariant", async () => {
    const ownType = await createType();
    let release, locked;
    const ready = new Promise((resolve) => (locked = resolve)),
      hold = new Promise((resolve) => (release = resolve));
    const archive = db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM property_types WHERE id=${ownType.id}::uuid FOR UPDATE`;
      locked();
      await hold;
      await tx.propertyType.update({ where: { id: ownType.id }, data: { archivedAt: new Date() } });
    });
    await ready;
    let completed = false;
    const marker = "Demo archive race " + randomUUID();
    const creation = request(
      "manager",
      body({ propertyTypeId: ownType.id, internalName: marker }),
    ).then((r) => {
      completed = true;
      return r;
    });
    try {
      await setTimeout(100);
      expect(completed).toBe(false);
    } finally {
      release();
    }
    await archive;
    expect((await creation).status).toBe(409);
    expect(await db.property.count({ where: { internalName: marker } })).toBe(0);
    const responses = await Promise.all([
      request("manager", body()),
      request("superadmin", body()),
    ]);
    expect(responses.map((r) => r.status)).toEqual([201, 201]);
  });
});
