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
});
