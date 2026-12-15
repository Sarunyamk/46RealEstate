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

  function editable(raw) {
    const {
      key: _key,
      dataType: _dataType,
      ...snapshot
    } = attributeDefinitionInputSchema.parse(raw);
    return snapshot;
  }
  function put(role, id, update, contentType = "application/json") {
    return fetch(`${url}/${id}`, {
      method: "PUT",
      headers: {
        "content-type": contentType,
        ...(role && { authorization: `Bearer ${tokens[role]}` }),
      },
      body: JSON.stringify(update),
    });
  }
  function deprecate(role, id, expectedVersion = 1, contentType = "application/json", extra = {}) {
    return fetch(`${url}/${id}/deprecate`, {
      method: "POST",
      headers: {
        "content-type": contentType,
        ...(role && { authorization: `Bearer ${tokens[role]}` }),
      },
      body: JSON.stringify({ expectedVersion, ...extra }),
    });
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
    const invalidActorScope = { createdById: actors.admin.id };
    const before = await db.attributeDefinition.count({ where: invalidActorScope });
    const invalid = [
      { key: "property-code" },
      { key: "bedrooms" },
      { key: "bed-room" },
      { key: "bathrooms" },
      { key: "bath-room" },
      { key: "floor-label" },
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
    expect(await db.attributeDefinition.count({ where: invalidActorScope })).toBe(before);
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

  test("names assigned Property Types including archived types without exposing persistence rows", async () => {
    const assigned = [];
    for (const name of ["Active", "Archived"])
      assigned.push(
        await db.propertyType.create({
          data: {
            key: `fixture-${randomUUID()}`,
            nameTh: `ประเภท ${name}`,
            nameEn: name,
            group: "OTHER",
            createdById: actors.admin.id,
          },
        }),
      );
    const original = await (
      await request("admin", body({ propertyTypeIds: assigned.map((type) => type.id) }))
    ).json();
    await db.propertyType.update({
      where: { id: assigned[1].id },
      data: { nameTh: "ชื่อแก้ไข เก็บเข้าคลัง", nameEn: "Renamed archived type", archivedAt: new Date() },
    });
    await db.attributeDefinition.update({
      where: { id: original.id },
      data: { createdAt: new Date("2104-01-01T00:00:00Z") },
    });
    const response = await request("admin", undefined, "?pageSize=1");
    expect(response.status).toBe(200);
    const record = (await response.json()).items[0];
    expect(record.id).toBe(original.id);
    expect(record.propertyTypes).toEqual(
      expect.arrayContaining([
        { id: assigned[0].id, nameTh: "ประเภท Active", nameEn: "Active", archived: false },
        {
          id: assigned[1].id,
          nameTh: "ชื่อแก้ไข เก็บเข้าคลัง",
          nameEn: "Renamed archived type",
          archived: true,
        },
      ]),
    );
    expect(record.propertyTypes).toHaveLength(2);
    expect(record.propertyTypeIds).toEqual(record.propertyTypes.map((type) => type.id));
    for (const type of record.propertyTypes)
      expect(Object.keys(type).sort()).toEqual(["archived", "id", "nameEn", "nameTh"]);
    await db.attributeDefinition.update({
      where: { id: original.id },
      data: { deprecatedAt: new Date() },
    });
  });

  test("revises every approved type atomically and preserves the original snapshot and creator", async () => {
    for (const dataType of ["TEXT", "NUMBER", "BOOLEAN", "SINGLE_SELECT", "MULTI_SELECT", "DATE"]) {
      const raw = body({
        dataType,
        helpTh: "เดิม",
        helpEn: "Original",
        ...(dataType.endsWith("SELECT") && { options: [option()] }),
      });
      const original = await (await request("admin", raw)).json();
      const before = await db.attributeDefinition.findUnique({ where: { id: original.id } });
      const oldSnapshot = await db.attributeDefinitionVersion.findUnique({
        where: { id: original.versionId },
        include: { options: true, propertyTypes: true },
      });
      const snapshot = editable({
        ...raw,
        labelEn: "Revised",
        helpTh: undefined,
        helpEn: undefined,
        ...(dataType.endsWith("SELECT") && {
          options: [option("pool"), { ...option(), labelEn: "Updated garden", sortOrder: 1 }],
        }),
        ...(dataType === "TEXT" && { multiline: true, validation: { maxLength: 500 } }),
        ...(dataType === "NUMBER" && {
          unitTh: "หน่วย",
          unitEn: "units",
          validation: { min: "-0.000001", max: "999999999999.123456" },
        }),
        ...(dataType === "DATE" && { validation: { min: "2026-01-01", max: "2026-12-31" } }),
        ...(dataType === "MULTI_SELECT" && { validation: { minSelected: 1, maxSelected: 2 } }),
      });
      const response = await put("manager", original.id, { expectedVersion: 1, snapshot });
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const updated = await response.json();
      expect(updated).toMatchObject({ id: original.id, version: 2 });
      expect(updated.versionId).not.toBe(original.versionId);
      expect(
        await db.attributeDefinitionVersion.findUnique({
          where: { id: original.versionId },
          include: { options: true, propertyTypes: true },
        }),
      ).toEqual(oldSnapshot);
      const after = await db.attributeDefinition.findUnique({
        where: { id: original.id },
        include: {
          versions: {
            orderBy: { version: "desc" },
            include: { options: true, propertyTypes: true },
          },
        },
      });
      expect(after.key).toBe(raw.key);
      expect(after.createdById).toBe(before.createdById);
      expect(after.createdAt).toEqual(before.createdAt);
      expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime());
      expect(after.versions).toHaveLength(2);
      const latest = after.versions[0];
      expect(latest).toMatchObject({
        version: 2,
        dataType,
        labelEn: "Revised",
        createdById: actors.manager.id,
        helpTh: null,
        helpEn: null,
      });
      expect(latest.propertyTypes).toHaveLength(1);
      if (dataType.endsWith("SELECT")) expect(latest.options).toHaveLength(2);
      if (dataType === "NUMBER") expect(latest.validation.max).toBe("999999999999.123456");
      const audit = await db.auditEvent.findMany({
        where: { targetId: original.id, action: "property.attribute.updated" },
      });
      expect(audit).toHaveLength(1);
      expect(audit[0]).toMatchObject({
        actorId: actors.manager.id,
        result: "SUCCEEDED",
        safeChanges: {
          before: { version: 1, versionId: original.versionId },
          after: { version: 2, versionId: updated.versionId },
        },
      });
      const noChange = await put("manager", original.id, { expectedVersion: 2, snapshot });
      expect(noChange.status).toBe(200);
      expect(await noChange.json()).toEqual(updated);
      expect(
        (await db.attributeDefinition.findUnique({ where: { id: original.id } })).updatedAt,
      ).toEqual(after.updatedAt);
      expect(
        await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
      ).toBe(2);
      expect(
        await db.auditEvent.count({
          where: { targetId: original.id, action: "property.attribute.updated" },
        }),
      ).toBe(1);
    }
  });

  test("rejects immutable fields, invalid snapshots and mismatched type configuration before writing", async () => {
    const raw = body();
    const original = await (await request("admin", raw)).json();
    const snapshot = editable(raw);
    for (const change of [
      { expectedVersion: 0, snapshot },
      { expectedVersion: 1, snapshot: { ...snapshot, key: "changed" } },
      { expectedVersion: 1, snapshot: { ...snapshot, dataType: "NUMBER" } },
      { expectedVersion: 1, snapshot: { ...snapshot, createdById: actors.manager.id } },
      { expectedVersion: 1, snapshot: { ...snapshot, validation: { minLength: 1 } } },
      { expectedVersion: 1, snapshot: { ...snapshot, propertyTypeIds: [] } },
      {
        expectedVersion: 1,
        snapshot: { ...snapshot, propertyTypeIds: [type.id, type.id.toUpperCase()] },
      },
      { expectedVersion: 1, snapshot: { ...snapshot, isFilterable: true } },
      { expectedVersion: 1, snapshot: { ...snapshot, options: [option()] } },
      { expectedVersion: 1, snapshot: { ...snapshot, sortOrder: 2147483648 } },
      { expectedVersion: 1, snapshot: { ...snapshot, validation: { execute: "bad" } } },
    ])
      expect((await put("admin", original.id, change)).status).toBe(400);
    expect((await put("admin", "invalid-uuid", { expectedVersion: 1, snapshot })).status).toBe(400);
    expect(
      (await put("admin", original.id, { expectedVersion: 1, snapshot }, "text/plain")).status,
    ).toBe(415);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
    ).toBe(1);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.updated" },
      }),
    ).toBe(0);
  });

  test("enforces live session, role and individual capability at the update boundary", async () => {
    const raw = body();
    const original = await (await request("admin", raw)).json();
    const update = { expectedVersion: 1, snapshot: { ...editable(raw), labelEn: "Updated" } };
    expect((await put(null, original.id, update)).status).toBe(401);
    expect((await put("agent", original.id, update)).status).toBe(403);
    await db.userGrant.create({
      data: {
        userId: actors.manager.id,
        capabilityKey,
        effect: "DENY",
      },
    });
    expect((await put("manager", original.id, update)).status).toBe(403);
    await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    const logged = await auth.login({ email: actors.manager.email, password });
    const session = await auth.getSession(logged.token);
    await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    const response = await fetch(`${url}/${original.id}`, {
      method: "PUT",
      headers: { authorization: `Bearer ${logged.token}`, "content-type": "application/json" },
      body: JSON.stringify(update),
    });
    expect(response.status).toBe(401);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
    ).toBe(1);
  });

  test("keeps archived applicability only when already assigned and rejects unavailable definitions", async () => {
    const assigned = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "OTHER",
        nameTh: "เดิม",
        nameEn: "Existing",
        createdById: actors.admin.id,
      },
    });
    const raw = body({ propertyTypeIds: [assigned.id] });
    const original = await (await request("admin", raw)).json();
    await db.propertyType.update({ where: { id: assigned.id }, data: { archivedAt: new Date() } });
    const snapshot = { ...editable(raw), labelEn: "Kept historical applicability" };
    expect((await put("admin", original.id, { expectedVersion: 1, snapshot })).status).toBe(200);
    const other = await (await request("admin", body())).json();
    expect((await put("admin", other.id, { expectedVersion: 1, snapshot })).status).toBe(400);
    expect((await put("admin", randomUUID(), { expectedVersion: 1, snapshot })).status).toBe(404);
    await db.attributeDefinition.update({
      where: { id: original.id },
      data: { deprecatedAt: new Date() },
    });
    expect((await put("admin", original.id, { expectedVersion: 2, snapshot })).status).toBe(409);
  });

  test("serializes concurrent revisions and rejects stale writers without overwriting snapshots", async () => {
    const raw = body();
    const original = await (await request("admin", raw)).json();
    const responses = await Promise.all(
      ["admin", "manager"].map((role) =>
        put(role, original.id, {
          expectedVersion: 1,
          snapshot: { ...editable(raw), labelEn: role },
        }),
      ),
    );
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
    ).toBe(2);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.updated" },
      }),
    ).toBe(1);
    expect(
      (await put("admin", original.id, { expectedVersion: 1, snapshot: editable(raw) })).status,
    ).toBe(409);
  });

  test("serializes newly assigned applicability against concurrent type archive", async () => {
    const raw = body();
    const original = await (await request("admin", raw)).json();
    const concurrent = await db.propertyType.create({
      data: {
        key: `fixture-${randomUUID()}`,
        group: "OTHER",
        nameTh: "ทดสอบพร้อมกัน",
        nameEn: "Concurrent revision applicability",
        createdById: actors.admin.id,
      },
    });
    const [updated, archived] = await Promise.all([
      put("manager", original.id, {
        expectedVersion: 1,
        snapshot: { ...editable(raw), propertyTypeIds: [concurrent.id] },
      }),
      fetch(url.replace("attribute-definitions", `property-types/${concurrent.id}/archive`), {
        method: "POST",
        headers: { authorization: `Bearer ${tokens.admin}` },
      }),
    ]);
    expect([200, 400]).toContain(updated.status);
    expect(archived.status).toBe(204);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
    ).toBe(updated.status === 200 ? 2 : 1);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.updated" },
      }),
    ).toBe(updated.status === 200 ? 1 : 0);
  });

  test("rolls back revisions and timestamps if audit fails and rechecks direct command validation", async () => {
    const raw = body({ dataType: "MULTI_SELECT", options: [option()] });
    const original = await (await request("admin", raw)).json();
    const before = await db.attributeDefinition.findUnique({ where: { id: original.id } });
    const session = await auth.getSession(tokens.admin);
    const command = {
      definitionId: original.id,
      update: { expectedVersion: 1, snapshot: { ...editable(raw), options: [option("pool")] } },
      actorId: actors.admin.id,
      actorSessionId: session.id,
      correlationId: "invalid-uuid",
    };
    await expect(service.updateAttribute(command)).rejects.toThrow();
    expect(await db.attributeDefinition.findUnique({ where: { id: original.id } })).toEqual(before);
    expect(
      await db.attributeDefinitionVersion.count({ where: { definitionId: original.id } }),
    ).toBe(1);
    expect(
      await db.attributeOption.count({ where: { version: { definitionId: original.id } } }),
    ).toBe(1);
    expect(
      await db.attributeTypeAssignment.count({ where: { version: { definitionId: original.id } } }),
    ).toBe(1);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.updated" },
      }),
    ).toBe(0);
    await expect(
      service.updateAttribute({
        ...command,
        update: { ...command.update, snapshot: { ...command.update.snapshot, key: "injected" } },
      }),
    ).resolves.toEqual({ status: "invalid-input" });
  });

  test("deprecates once under concurrent retries while preserving keys and all historical snapshots", async () => {
    const raw = body({ dataType: "MULTI_SELECT", options: [option("garden"), option("pool")] });
    const original = await (await request("admin", raw)).json();
    const snapshot = { ...editable(raw), labelEn: "Version two before deprecation" };
    expect((await put("manager", original.id, { expectedVersion: 1, snapshot })).status).toBe(200);
    const history = await db.attributeDefinitionVersion.findMany({
      where: { definitionId: original.id },
      orderBy: { version: "asc" },
      include: { options: true, propertyTypes: true },
    });
    const before = await db.attributeDefinition.findUnique({ where: { id: original.id } });
    const responses = await Promise.all([
      deprecate("manager", original.id, 2),
      deprecate("admin", original.id, 2),
    ]);
    for (const response of responses) {
      expect(response.status).toBe(204);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.text()).toBe("");
    }
    const after = await db.attributeDefinition.findUnique({ where: { id: original.id } });
    expect(after.deprecatedAt).toBeInstanceOf(Date);
    expect(after.updatedAt).toEqual(after.deprecatedAt);
    expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime());
    expect(after.key).toBe(raw.key);
    expect(after.createdAt).toEqual(before.createdAt);
    expect(after.createdById).toBe(before.createdById);
    expect(
      await db.attributeDefinitionVersion.findMany({
        where: { definitionId: original.id },
        orderBy: { version: "asc" },
        include: { options: true, propertyTypes: true },
      }),
    ).toEqual(history);
    const audits = await db.auditEvent.findMany({
      where: { targetId: original.id, action: "property.attribute.deprecated" },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      result: "SUCCEEDED",
      capabilityKey,
      safeChanges: {
        before: { deprecatedAt: null },
        after: { deprecatedAt: after.deprecatedAt.toISOString(), version: 2 },
      },
    });
    expect((await deprecate("admin", original.id, 1)).status).toBe(204);
    expect(await db.attributeDefinition.findUnique({ where: { id: original.id } })).toEqual(after);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.deprecated" },
      }),
    ).toBe(1);
    expect((await put("admin", original.id, { expectedVersion: 2, snapshot })).status).toBe(409);
    expect((await request("admin", raw)).status).toBe(409);
    const list = await (await request("admin", undefined, "?pageSize=100")).json();
    expect(list.items.some((item) => item.id === original.id)).toBe(false);
  });

  test("checks deprecation authorization and version/body boundaries before changing state", async () => {
    const original = await (await request("admin", body())).json();
    expect((await deprecate(null, original.id)).status).toBe(401);
    expect((await deprecate("agent", original.id)).status).toBe(403);
    await db.userGrant.create({
      data: { userId: actors.manager.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await deprecate("manager", original.id)).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    }
    expect((await deprecate("admin", original.id, 2)).status).toBe(409);
    expect((await deprecate("admin", randomUUID())).status).toBe(404);
    expect((await deprecate("admin", "invalid-uuid")).status).toBe(400);
    for (const expected of [0, -1, 1.5, "1", 2147483648, null])
      expect((await deprecate("admin", original.id, expected)).status).toBe(400);
    expect((await deprecate("admin", original.id, 1, "text/plain")).status).toBe(415);
    expect(
      (
        await deprecate("admin", original.id, 1, "application/json", {
          createdById: actors.manager.id,
        })
      ).status,
    ).toBe(400);
    expect(
      (await db.attributeDefinition.findUnique({ where: { id: original.id } })).deprecatedAt,
    ).toBeNull();
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.deprecated" },
      }),
    ).toBe(0);
  });

  test("serializes deprecation against another actor revising the same definition", async () => {
    const raw = body();
    const original = await (await request("admin", raw)).json();
    const [revision, retired] = await Promise.all([
      put("manager", original.id, {
        expectedVersion: 1,
        snapshot: { ...editable(raw), labelEn: "Concurrent revision" },
      }),
      deprecate("admin", original.id),
    ]);
    expect([
      [200, 409],
      [409, 204],
    ]).toContainEqual([revision.status, retired.status]);
    const stored = await db.attributeDefinition.findUnique({
      where: { id: original.id },
      include: { versions: true },
    });
    expect(stored.versions).toHaveLength(revision.status === 200 ? 2 : 1);
    expect(stored.deprecatedAt !== null).toBe(retired.status === 204);
    expect(
      await db.auditEvent.count({
        where: {
          targetId: original.id,
          action: { in: ["property.attribute.updated", "property.attribute.deprecated"] },
        },
      }),
    ).toBe(1);
  });

  test("rolls back deprecation on audit failure and rechecks direct command and session", async () => {
    const original = await (await request("admin", body())).json();
    const before = await db.attributeDefinition.findUnique({ where: { id: original.id } });
    const session = await auth.getSession(tokens.admin);
    const command = {
      definitionId: original.id,
      expectedVersion: 1,
      actorId: actors.admin.id,
      actorSessionId: session.id,
      correlationId: "invalid-uuid",
    };
    await expect(service.deprecateAttribute(command)).rejects.toThrow();
    expect(await db.attributeDefinition.findUnique({ where: { id: original.id } })).toEqual(before);
    expect(
      await db.auditEvent.count({
        where: { targetId: original.id, action: "property.attribute.deprecated" },
      }),
    ).toBe(0);
    await expect(service.deprecateAttribute({ ...command, expectedVersion: 0 })).resolves.toEqual({
      status: "invalid-input",
    });
    const logged = await auth.login({ email: actors.manager.email, password });
    const revoked = await auth.getSession(logged.token);
    await db.session.update({ where: { id: revoked.id }, data: { revokedAt: new Date() } });
    await expect(
      service.deprecateAttribute({
        ...command,
        actorId: actors.manager.id,
        actorSessionId: revoked.id,
        correlationId: randomUUID(),
      }),
    ).resolves.toEqual({ status: "invalid-session" });
    const response = await fetch(`${url}/${original.id}/deprecate`, {
      method: "POST",
      headers: { authorization: `Bearer ${logged.token}`, "content-type": "application/json" },
      body: JSON.stringify({ expectedVersion: 1 }),
    });
    expect(response.status).toBe(401);
    expect(
      (await db.attributeDefinition.findUnique({ where: { id: original.id } })).deprecatedAt,
    ).toBeNull();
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
