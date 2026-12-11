import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertySchemaService } from "../dist/modules/property-schema/property-schema.service.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY as capabilityKey } from "../dist/modules/property-schema/property-schema.constants.js";
import { attributeDefinitionInputSchema } from "../dist/modules/property-schema/schemas/attribute-definition.schema.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

describe.skipIf(!process.env.TEST_DATABASE_URL)("Attribute Definitions HTTP", () => {
  let app, db, url, auth, service, type;
  const actors = {},
    tokens = {};
  const password = "Attribute schema fixture password";
  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    url = (await app.getUrl()) + "/api/v1/admin/attribute-definitions";
    db = app.get(PrismaService).client;
    auth = app.get(AuthService);
    service = app.get(PropertySchemaService);
    const passwordHash = await app.get(PASSWORD_HASHER).hash(password);
    await db.capability.createMany({ data: [{ key: capabilityKey }], skipDuplicates: true });
    for (const key of ["superadmin", "admin", "manager", "agent"]) {
      const role = await ensureInternalRole(db, key);
      await db.roleCapability.createMany({
        data: [{ roleId: role.id, capabilityKey }],
        skipDuplicates: true,
      });
      actors[key] = await db.internalUser.create({
        data: {
          roleId: role.id,
          email: `${randomUUID()}@example.test`,
          displayName: "Attribute creator fixture",
          status: "ACTIVE",
          passwordHash,
        },
      });
      tokens[key] = (await auth.login({ email: actors[key].email, password })).token;
    }
    type = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "RESIDENTIAL",
        nameTh: "ประเภททดสอบ",
        nameEn: "Attribute HTTP fixture",
        createdById: actors.admin.id,
      },
    });
  });
  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function body(overrides = {}) {
    return {
      key: `fixture-${randomUUID()}`,
      labelTh: " สวนส่วนกลาง ",
      labelEn: " Shared garden ",
      dataType: "BOOLEAN",
      propertyTypeIds: [type.id],
      ...overrides,
    };
  }
  function request(role, data, query = "", contentType = "application/json") {
    return fetch(url + query, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        "content-type": contentType,
        ...(role && { authorization: `Bearer ${tokens[role]}` }),
      },
      ...(data !== undefined && { body: JSON.stringify(data) }),
    });
  }
  function option(key = "garden") {
    return { key, labelTh: "สวน", labelEn: "Garden" };
  }

  test("creates all approved types with normalized metadata, first version and attributed atomic audit", async () => {
    for (const dataType of ["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"]) {
      const input = body({
        dataType,
        ...(dataType === "TEXT" && {
          multiline: true,
          validation: { minLength: 1, maxLength: 1000 },
        }),
        ...(dataType === "NUMBER" && {
          unitTh: "ตัว",
          unitEn: "units",
          validation: { min: "0", max: "99.125", integer: false },
        }),
        ...(dataType.endsWith("SELECT") && { options: [option(), option("pool")] }),
        ...(dataType === "MULTI_SELECT" && { validation: { minSelected: 1, maxSelected: 2 } }),
        ...(dataType === "DATE" && { validation: { min: "2026-01-01", max: "2026-12-31" } }),
      });
      const response = await request("manager", input);
      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const created = await response.json();
      expect(created).toMatchObject({
        id: expect.any(String),
        versionId: expect.any(String),
        version: 1,
      });
      const version = await db.attributeDefinitionVersion.findUniqueOrThrow({
        where: { id: created.versionId },
        include: { options: true, propertyTypes: true },
      });
      expect(version).toMatchObject({
        version: 1,
        labelTh: "สวนส่วนกลาง",
        labelEn: "Shared garden",
        dataType,
        createdById: actors.manager.id,
        isPublic: false,
        isFilterable: false,
      });
      expect(version.propertyTypes.map((item) => item.propertyTypeId)).toEqual([type.id]);
      expect(version.options).toHaveLength(dataType.endsWith("SELECT") ? 2 : 0);
      expect(await db.auditEvent.findMany({ where: { targetId: created.id } })).toMatchObject([
        {
          actorId: actors.manager.id,
          action: "property.attribute.created",
          capabilityKey,
          correlationId: response.headers.get("x-correlation-id"),
          result: "SUCCEEDED",
        },
      ]);
    }
  });

  test("requires session, eligible role and live capability for create and list", async () => {
    expect((await request(undefined, body())).status).toBe(401);
    expect((await request(undefined)).status).toBe(401);
    expect((await request("agent", body())).status).toBe(403);
    expect((await request("agent")).status).toBe(403);
    await db.userGrant.create({
      data: { userId: actors.manager.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await request("manager", body())).status).toBe(403);
      expect((await request("manager")).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    }
    expect((await request("admin", body())).status).toBe(201);
    expect((await request("superadmin", body())).status).toBe(201);
  });

  test("rejects core fields, unknown payload, arbitrary configuration and invalid type-specific constraints", async () => {
    const before = await db.attributeDefinition.count();
    const invalid = [
      { key: "property-code" },
      { key: "publication-status" },
      { key: "price" },
      { key: "session" },
      { key: "Bad_Key" },
      { sortOrder: 2147483648 },
      { createdById: actors.agent.id },
      { version: 2 },
      { labelEn: " " },
      { dataType: "UNKNOWN" },
      { propertyTypeIds: [] },
      { propertyTypeIds: [type.id, type.id.toUpperCase()] },
      { propertyTypeIds: ["bad"] },
      { multiline: true },
      { options: [option()] },
      { validation: { min: 0 } },
      { isFilterable: true },
      { isSearchable: true },
      { isComparable: true },
      { unitTh: "ตัว" },
      { dataType: "TEXT", validation: { maxLength: 10001 } },
      { dataType: "TEXT", validation: { minLength: 10, maxLength: 2 } },
      { dataType: "TEXT", validation: { pattern: "(a+)+$" } },
      { dataType: "NUMBER", validation: { min: "5", max: "2" } },
      { dataType: "NUMBER", validation: { min: "abc", max: "4" } },
      { dataType: "NUMBER", validation: { min: 0 } },
      { dataType: "NUMBER", validation: { min: "1234567890123" } },
      { dataType: "NUMBER", unitTh: "ตัว" },
      { dataType: "DATE", validation: { min: "2026-12-31", max: "2026-01-01" } },
      { dataType: "DATE", validation: { min: "2026-02-30" } },
      { dataType: "SINGLE_SELECT" },
      { dataType: "SINGLE_SELECT", options: [{ ...option(), sortOrder: 2147483648 }] },
      { dataType: "SINGLE_SELECT", options: [option(), option()] },
      { dataType: "MULTI_SELECT", options: [option()], validation: { maxSelected: 2 } },
      {
        dataType: "MULTI_SELECT",
        options: [option()],
        validation: { minSelected: 1, maxSelected: 0 },
      },
      { validation: { script: "return true" } },
    ];
    for (const overrides of invalid) {
      const response = await request("admin", body(overrides));
      expect(response.status, JSON.stringify(overrides)).toBe(400);
    }
    expect((await request("admin", body(), "", "text/plain")).status).toBe(415);
    expect(await db.attributeDefinition.count()).toBe(before);
    expect(
      (
        await request(
          "admin",
          body({
            dataType: "NUMBER",
            validation: { min: "-0.000002", max: "-0.000001" },
            isPublic: true,
            isFilterable: true,
          }),
        )
      ).status,
    ).toBe(201);
  });

  test("rejects missing and archived applicability and serializes creation against concurrent type archive", async () => {
    expect((await request("admin", body({ propertyTypeIds: [randomUUID()] }))).status).toBe(400);
    const archived = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "OTHER",
        nameTh: "เก็บเข้าคลัง",
        nameEn: "Archived fixture",
        createdById: actors.admin.id,
        archivedAt: new Date(),
      },
    });
    expect((await request("admin", body({ propertyTypeIds: [archived.id] }))).status).toBe(400);
    const concurrent = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "OTHER",
        nameTh: "ทดสอบพร้อมกัน",
        nameEn: "Concurrent fixture",
        createdById: actors.admin.id,
      },
    });
    const input = body({ propertyTypeIds: [concurrent.id] });
    const [created, archive] = await Promise.all([
      request("manager", input),
      fetch(url.replace("attribute-definitions", `property-types/${concurrent.id}/archive`), {
        method: "POST",
        headers: { authorization: `Bearer ${tokens.admin}` },
      }),
    ]);
    expect([201, 400]).toContain(created.status);
    expect(archive.status).toBe(204);
    expect(await db.attributeDefinition.count({ where: { key: input.key } })).toBe(
      created.status === 201 ? 1 : 0,
    );
  });

  test("reserves duplicate and deprecated keys under concurrent requests without partial versions or audit", async () => {
    const input = body();
    const responses = await Promise.all([request("admin", input), request("manager", input)]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    const { id } = await responses.find((response) => response.status === 201).json();
    expect(await db.attributeDefinitionVersion.count({ where: { definitionId: id } })).toBe(1);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.attribute.created" } }),
    ).toBe(1);
    await db.attributeDefinition.update({ where: { id }, data: { deprecatedAt: new Date() } });
    expect((await request("admin", input)).status).toBe(409);
  });

  test("lists latest snapshots deterministically, omits deprecated definitions and validates pagination", async () => {
    const ids = [];
    for (let index = 0; index < 3; index++) {
      const { id } = await (await request("admin", body())).json();
      await db.attributeDefinition.update({
        where: { id },
        data: {
          createdAt: new Date("2103-01-01T00:00:00Z"),
          ...(index === 2 && { deprecatedAt: new Date() }),
        },
      });
      if (index < 2) ids.push(id);
    }
    await db.attributeDefinitionVersion.create({
      data: {
        definitionId: ids[0],
        version: 2,
        dataType: "TEXT",
        labelTh: "เวอร์ชันใหม่",
        labelEn: "Latest snapshot",
        createdById: actors.admin.id,
      },
    });
    const first = await request("admin", undefined, "?pageSize=1");
    expect(first.headers.get("cache-control")).toBe("no-store");
    const one = await first.json();
    const two = await (await request("admin", undefined, "?pageSize=1&page=2")).json();
    expect([one.items[0].id, two.items[0].id]).toEqual([...ids].sort().reverse());
    const latest = [...one.items, ...two.items].find((item) => item.id === ids[0]);
    expect(latest).toMatchObject({
      version: 2,
      labelEn: "Latest snapshot",
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
      versionCreatedAt: expect.any(String),
    });
    expect(one.totalPages).toBe(Math.min(one.totalItems, 1000));
    const text = JSON.stringify(one);
    expect(text).not.toContain("passwordHash");
    expect(text).not.toContain(actors.admin.email);
    for (const query of ["?page=1001", "?pageSize=101", "?page=1&page=2", "?dataType=TEXT"])
      expect((await request("admin", undefined, query)).status).toBe(400);
  });

  test("rolls back definition, snapshot and child rows on audit failure and refuses invalid direct commands", async () => {
    const session = await auth.getSession(tokens.admin);
    const raw = body({ dataType: "MULTI_SELECT", options: [option()] });
    const input = attributeDefinitionInputSchema.parse(raw);
    await expect(
      service.createAttribute({
        ...input,
        actorId: actors.admin.id,
        actorSessionId: session.id,
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.attributeDefinition.count({ where: { key: input.key } })).toBe(0);
    await expect(
      service.createAttribute({
        ...input,
        key: "publication-status",
        actorId: actors.admin.id,
        actorSessionId: session.id,
        correlationId: randomUUID(),
      }),
    ).resolves.toEqual({ status: "invalid-input" });
    await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    expect((await request("admin", body())).status).toBe(401);
    await expect(
      service.createAttribute({
        ...input,
        actorId: actors.admin.id,
        actorSessionId: session.id,
        correlationId: randomUUID(),
      }),
    ).resolves.toEqual({ status: "invalid-session" });
  });
});
