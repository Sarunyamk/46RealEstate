import { randomUUID } from "node:crypto";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PropertySchemaService } from "../dist/modules/property-schema/property-schema.service.js";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY as capabilityKey } from "../dist/modules/property-schema/property-schema.constants.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const password = "Property schema fixture password";

describe.skipIf(!process.env.TEST_DATABASE_URL)("Property Types HTTP", () => {
  let app, db, url, service, auth, hash;
  const actors = {};
  const tokens = {};

  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    url = (await app.getUrl()) + "/api/v1/admin/property-types";
    db = app.get(PrismaService).client;
    auth = app.get(AuthService);
    service = app.get(PropertySchemaService);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    await db.capability.createMany({ data: [{ key: capabilityKey }], skipDuplicates: true });
    for (const key of ["superadmin", "admin", "manager", "agent"]) {
      const role = await ensureInternalRole(db, key);
      // Include Agent to prove that a capability cannot override the role boundary.
      await db.roleCapability.createMany({
        data: [{ roleId: role.id, capabilityKey }],
        skipDuplicates: true,
      });
      const actor = await db.internalUser.create({
        data: {
          roleId: role.id,
          displayName: "Property Schema fixture",
          email: `${randomUUID()}@example.test`,
          status: "ACTIVE",
          passwordHash: hash,
        },
      });
      actors[key] = actor;
      tokens[key] = (await auth.login({ email: actor.email, password })).token;
    }
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function body() {
    return {
      key: `fixture-${randomUUID()}`,
      group: "RESIDENTIAL",
      nameTh: " คอนโดทดสอบ ",
      nameEn: " Condo fixture ",
    };
  }

  function request(role, data, query = "") {
    return fetch(url + query, {
      method: data === undefined ? "GET" : "POST",
      headers: {
        ...(role && { authorization: `Bearer ${tokens[role]}` }),
        "content-type": "application/json",
      },
      ...(data !== undefined && { body: JSON.stringify(data) }),
    });
  }

  function patchType(id, role, changes, contentType = "application/json") {
    return fetch(`${url}/${id}`, {
      method: "PATCH",
      headers: {
        "content-type": contentType,
        ...(role && { authorization: `Bearer ${tokens[role]}` }),
      },
      body: JSON.stringify(changes),
    });
  }

  function archiveType(id, role) {
    return fetch(`${url}/${id}/archive`, {
      method: "POST",
      headers: role ? { authorization: `Bearer ${tokens[role]}` } : {},
    });
  }

  test("creates once under concurrent requests and attributes the write and audit to the session", async () => {
    const input = body();
    const responses = await Promise.all([request("manager", input), request("manager", input)]);
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    const created = responses.find(({ status }) => status === 201);
    const { id } = await created.json();
    expect(created.headers.get("cache-control")).toBe("no-store");
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toMatchObject({
      nameTh: "คอนโดทดสอบ",
      nameEn: "Condo fixture",
      createdById: actors.manager.id,
    });
    expect(await db.auditEvent.findMany({ where: { targetId: id } })).toMatchObject([
      {
        actorId: actors.manager.id,
        capabilityKey,
        action: "property.type.created",
        correlationId: created.headers.get("x-correlation-id"),
      },
    ]);
  });

  test("requires an eligible role, session and capability and rejects client attribution", async () => {
    expect((await request(undefined, body())).status).toBe(401);
    expect((await request("agent", body())).status).toBe(403);
    expect((await request("agent")).status).toBe(403);
    expect((await request("admin", { ...body(), createdById: actors.agent.id })).status).toBe(400);
    expect((await request("admin", { ...body(), key: "Bad_Key" })).status).toBe(400);
    expect((await request("admin", { ...body(), nameEn: " " })).status).toBe(400);
    await db.userGrant.create({
      data: { userId: actors.manager.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await request("manager", body())).status).toBe(403);
      expect((await request("manager")).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    }
    expect((await request("superadmin", body())).status).toBe(201);
  });

  test("paginates deterministically, excludes archived types and validates query bounds", async () => {
    const ids = [];
    for (let index = 0; index < 3; index++) {
      const row = await db.propertyType.create({
        data: {
          ...body(),
          nameTh: "คอนโดทดสอบ",
          nameEn: "Condo fixture",
          createdById: actors.admin.id,
          createdAt: new Date("2101-01-01T00:00:00Z"),
          ...(index === 2 && { archivedAt: new Date() }),
        },
      });
      if (index < 2) ids.push(row.id);
    }
    const first = await (await request("admin", undefined, "?pageSize=1")).json();
    const second = await (await request("admin", undefined, "?pageSize=1&page=2")).json();
    expect([first.items[0].id, second.items[0].id]).toEqual(ids.sort().reverse());
    expect(first.items[0]).toMatchObject({
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(first.totalPages).toBe(first.totalItems);
    const archived = await db.propertyType.findFirstOrThrow({
      where: { archivedAt: { not: null } },
    });
    expect(
      (
        await request("manager", {
          key: archived.key,
          group: archived.group,
          nameTh: archived.nameTh,
          nameEn: archived.nameEn,
        })
      ).status,
    ).toBe(409);
    for (const query of ["?pageSize=101", "?page=1001", "?page=1&page=2", "?group=LAND"]) {
      expect((await request("admin", undefined, query)).status).toBe(400);
    }
  });

  test("rolls back creation when audit persistence fails and rejects a revoked session", async () => {
    const session = await auth.getSession(tokens.admin);
    const input = {
      ...body(),
      actorId: actors.admin.id,
      actorSessionId: session.id,
      correlationId: "invalid-uuid",
    };
    await expect(service.createType(input)).rejects.toThrow();
    expect(await db.propertyType.count({ where: { key: input.key } })).toBe(0);
    await db.session.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    expect((await request("admin", body())).status).toBe(401);
    await expect(service.createType({ ...input, correlationId: randomUUID() })).resolves.toEqual({
      status: "invalid-session",
    });
  });

  test("updates names and group with one audit event, preserves identity and makes retries harmless", async () => {
    const input = body();
    const { id } = await (await request("manager", input)).json();
    const original = await db.propertyType.findUniqueOrThrow({ where: { id } });
    const initial = new Date("2020-01-01T00:00:00Z");
    await db.propertyType.update({ where: { id }, data: { updatedAt: initial } });
    const changes = { nameTh: " ที่ดินแก้ไข ", group: "LAND" };
    const responses = await Promise.all([
      patchType(id, "manager", changes),
      patchType(id, "superadmin", changes),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    expect(responses[0].headers.get("cache-control")).toBe("no-store");
    const updated = await db.propertyType.findUniqueOrThrow({ where: { id } });
    expect(updated).toMatchObject({
      key: original.key,
      createdAt: original.createdAt,
      createdById: original.createdById,
      nameTh: "ที่ดินแก้ไข",
      nameEn: original.nameEn,
      group: "LAND",
    });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(initial.getTime());
    const audits = await db.auditEvent.findMany({
      where: { targetId: id, action: "property.type.updated" },
    });
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({
      capabilityKey,
      safeChanges: {
        before: { nameTh: original.nameTh, nameEn: original.nameEn, group: original.group },
        after: { nameTh: "ที่ดินแก้ไข", nameEn: original.nameEn, group: "LAND" },
      },
    });
    expect(responses.map((response) => response.headers.get("x-correlation-id"))).toContain(
      audits[0].correlationId,
    );
    expect((await patchType(id, "manager", changes)).status).toBe(204);
    const retried = await db.propertyType.findUniqueOrThrow({ where: { id } });
    expect(retried.updatedAt).toEqual(updated.updatedAt);
  });

  test("serializes partial changes without overwriting another field", async () => {
    const { id } = await (await request("manager", body())).json();
    const responses = await Promise.all([
      patchType(id, "manager", { nameTh: "ชื่อใหม่" }),
      patchType(id, "superadmin", { nameEn: "New English name" }),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toMatchObject({
      nameTh: "ชื่อใหม่",
      nameEn: "New English name",
    });
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.updated" } }),
    ).toBe(2);
  });

  test("enforces update session, scope, payload and archive protections", async () => {
    const { id } = await (await request("manager", body())).json();
    expect((await patchType(id, undefined, { nameTh: "ทดสอบ" })).status).toBe(401);
    expect((await patchType(id, "agent", { nameTh: "ทดสอบ" })).status).toBe(403);
    expect((await patchType(id, "admin", { nameTh: "ทดสอบ" })).status).toBe(401);
    for (const changes of [
      {},
      { nameEn: " " },
      { key: "new-key" },
      { createdById: actors.agent.id },
      { archivedAt: new Date().toISOString() },
      { group: "UNKNOWN" },
    ]) {
      expect((await patchType(id, "manager", changes)).status).toBe(400);
    }
    expect((await patchType("invalid", "manager", { nameTh: "ทดสอบ" })).status).toBe(400);
    expect((await patchType(randomUUID(), "manager", { nameTh: "ทดสอบ" })).status).toBe(404);
    expect((await patchType(id, "manager", { nameTh: "ทดสอบ" }, "text/plain")).status).toBe(415);
    await db.userGrant.create({
      data: { userId: actors.manager.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await patchType(id, "manager", { nameTh: "ทดสอบ" })).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    }
    const archivedAt = new Date();
    await db.propertyType.update({ where: { id }, data: { archivedAt } });
    expect((await patchType(id, "manager", { nameTh: "ทดสอบ" })).status).toBe(409);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.updated" } }),
    ).toBe(0);
  });

  test("archives once under concurrent requests, keeps data and reserved key, and excludes it from active totals", async () => {
    const input = body();
    const { id } = await (await request("manager", input)).json();
    const original = await db.propertyType.findUniqueOrThrow({ where: { id } });
    const before = await (await request("manager", undefined, "?pageSize=100")).json();
    expect(before.items.some((type) => type.id === id)).toBe(true);
    const responses = await Promise.all([
      archiveType(id, "manager"),
      archiveType(id, "superadmin"),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    expect(responses[0].headers.get("cache-control")).toBe("no-store");
    expect(await responses[0].text()).toBe("");
    const archived = await db.propertyType.findUniqueOrThrow({ where: { id } });
    expect(archived).toEqual({
      ...original,
      archivedAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
    expect(archived.updatedAt).toEqual(archived.archivedAt);
    const events = await db.auditEvent.findMany({
      where: { targetId: id, action: "property.type.archived" },
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      actorId: expect.stringMatching(new RegExp(`${actors.manager.id}|${actors.superadmin.id}`)),
      capabilityKey,
      result: "SUCCEEDED",
      safeChanges: {
        before: { archivedAt: null },
        after: { archivedAt: archived.archivedAt.toISOString() },
      },
    });
    expect(responses.map((response) => response.headers.get("x-correlation-id"))).toContain(
      events[0].correlationId,
    );
    expect((await archiveType(id, "manager")).status).toBe(204);
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toEqual(archived);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.archived" } }),
    ).toBe(1);
    const after = await (await request("manager", undefined, "?pageSize=100")).json();
    expect(after.items.some((type) => type.id === id)).toBe(false);
    // Other suites create types concurrently; scope the delta to this suite's actor.
    expect(after.items.filter((item) => item.createdById === actors.manager.id)).toHaveLength(
      before.items.filter((item) => item.createdById === actors.manager.id).length - 1,
    );
    expect((await request("manager", input)).status).toBe(409);
    expect((await patchType(id, "manager", { nameTh: "ห้ามแก้" })).status).toBe(409);
  });

  test("enforces archive session, role, grant and resource bounds before mutation", async () => {
    const { id } = await (await request("manager", body())).json();
    const original = await db.propertyType.findUniqueOrThrow({ where: { id } });
    expect((await archiveType(id, undefined)).status).toBe(401);
    expect((await archiveType(id, "agent")).status).toBe(403);
    // Admin session was revoked by the earlier lifecycle test.
    expect((await archiveType(id, "admin")).status).toBe(401);
    expect((await archiveType("invalid", "manager")).status).toBe(400);
    expect((await archiveType(randomUUID(), "manager")).status).toBe(404);
    await db.userGrant.create({
      data: { userId: actors.manager.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await archiveType(id, "manager")).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: actors.manager.id, capabilityKey } });
    }
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.archived" } }),
    ).toBe(0);
    const session = await auth.getSession(tokens.manager);
    await expect(
      service.archiveType({
        typeId: id,
        actorId: actors.manager.id,
        actorSessionId: randomUUID(),
        correlationId: randomUUID(),
      }),
    ).resolves.toEqual({ status: "invalid-session" });
    expect(session).toBeTruthy();
    const adminLogin = await auth.login({ email: actors.admin.email, password });
    const adminSession = await auth.getSession(adminLogin.token);
    await expect(
      service.archiveType({
        typeId: id,
        actorId: actors.admin.id,
        actorSessionId: adminSession.id,
        correlationId: randomUUID(),
      }),
    ).resolves.toEqual({ status: "archived" });
  });

  test("rolls back archive and timestamp when audit persistence fails", async () => {
    const { id } = await (await request("manager", body())).json();
    const original = await db.propertyType.findUniqueOrThrow({ where: { id } });
    const session = await auth.getSession(tokens.manager);
    await expect(
      service.archiveType({
        typeId: id,
        actorId: actors.manager.id,
        actorSessionId: session.id,
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.archived" } }),
    ).toBe(0);
  });

  test("serializes edits against archive so the archived row cannot change afterwards", async () => {
    const { id } = await (await request("manager", body())).json();
    const [edit, archive] = await Promise.all([
      patchType(id, "manager", { nameEn: "Before archive" }),
      archiveType(id, "superadmin"),
    ]);
    expect([204, 409]).toContain(edit.status);
    expect(archive.status).toBe(204);
    const archived = await db.propertyType.findUniqueOrThrow({ where: { id } });
    expect(archived.archivedAt).not.toBeNull();
    expect((await patchType(id, "manager", { nameEn: "After archive" })).status).toBe(409);
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toEqual(archived);
  });

  test("rolls back an update when audit persistence fails", async () => {
    const { id } = await (await request("manager", body())).json();
    const original = await db.propertyType.findUniqueOrThrow({ where: { id } });
    const session = await auth.getSession(tokens.manager);
    await expect(
      service.updateType({
        typeId: id,
        changes: { nameTh: "ห้ามบันทึก" },
        actorId: actors.manager.id,
        actorSessionId: session.id,
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await db.propertyType.findUniqueOrThrow({ where: { id } })).toEqual(original);
    expect(
      await db.auditEvent.count({ where: { targetId: id, action: "property.type.updated" } }),
    ).toBe(0);
  });
});
