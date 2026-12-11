import { randomUUID, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { beforeAll, afterAll, describe, test, expect, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const manage = "user.grant.manage",
  schema = "property.schema.manage",
  password = "Property Schema grant fixture password";
describe.skipIf(!process.env.TEST_DATABASE_URL)("Property Schema User Grants HTTP", () => {
  let app, db, auth, users, url, hash;
  const accounts = {},
    tokens = {};
  async function migrateCapability() {
    const sql = readFileSync(
      new URL(
        "../prisma/migrations/20261211100000_user_grant_management_capability/migration.sql",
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
  async function account(name, role = "manager", status = "ACTIVE") {
    const record = await db.internalUser.create({
      data: {
        displayName: "Grant " + name,
        email: randomUUID() + "@example.test",
        status,
        passwordHash: status === "INVITED" ? null : hash,
        roleId: (await ensureInternalRole(db, role)).id,
      },
    });
    accounts[name] = record;
    if (status === "ACTIVE")
      tokens[name] = (await auth.login({ email: record.email, password })).token;
    return record;
  }
  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    url = await app.getUrl();
    db = app.get(PrismaService).client;
    auth = app.get(AuthService);
    users = app.get(UserService);
    hash = await app.get(PASSWORD_HASHER).hash(password);
    for (const role of ["admin", "superadmin", "manager", "agent"])
      await ensureInternalRole(db, role);
    await db.capability.createMany({
      data: [
        manage,
        schema,
        "user.list.read",
        "user.role.manage",
        "audit.events.read",
        "fixture.unrelated",
      ].map((key) => ({ key })),
      skipDuplicates: true,
    });
    await migrateCapability();
    for (const role of ["admin", "superadmin", "manager"]) {
      const record = await ensureInternalRole(db, role);
      await db.roleCapability.createMany({
        data: [
          schema,
          ...(role === "manager"
            ? []
            : ["user.list.read", "user.role.manage", "audit.events.read"]),
        ].map((capabilityKey) => ({ roleId: record.id, capabilityKey })),
        skipDuplicates: true,
      });
    }
    await account("admin", "admin");
    await account("superadmin", "superadmin");
    await account("deniedAdmin", "admin");
    await account("manager");
    await account("agent", "agent");
    await account("target");
    await account("invited", "manager", "INVITED");
    await account("disabled", "manager", "DISABLED");
    await db.userGrant.createMany({
      data: [
        { userId: accounts.deniedAdmin.id, capabilityKey: manage, effect: "DENY" },
        ...["manager", "agent"].map((name) => ({
          userId: accounts[name].id,
          capabilityKey: manage,
          effect: "ALLOW",
        })),
      ],
    });
  });
  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });
  const endpoint = (id) => url + "/api/v1/admin/users/" + id + "/property-schema-grant";
  const headers = (name) => (name ? { authorization: "Bearer " + tokens[name] } : {});
  const get = (name, id = accounts.target.id) => fetch(endpoint(id), { headers: headers(name) });
  const put = (name, id, mode = "DENY", expectedOverride = "DEFAULT", extra = {}) =>
    fetch(endpoint(id), {
      method: "PUT",
      headers: { ...headers(name), "content-type": "application/json" },
      body: JSON.stringify({ mode, expectedOverride, ...extra }),
    });
  const grant = (id) =>
    db.userGrant.findUnique({
      where: { userId_capabilityKey: { userId: id, capabilityKey: schema } },
    });
  const audits = (id) =>
    db.auditEvent.findMany({
      where: { targetId: id, action: "user.grant.changed" },
      orderBy: { createdAt: "asc" },
    });
  async function schemaRequest(name, path, body) {
    return fetch(url + "/api/v1/admin/" + path, {
      method: body ? "POST" : "GET",
      headers: { ...headers(name), "content-type": "application/json" },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  }
  const typeBody = () => ({
    key: "fixture-" + randomUUID(),
    group: "OTHER",
    nameTh: "ประเภททดสอบสิทธิ์",
    nameEn: "Grant fixture",
  });

  test("seeds the management capability for administrative roles idempotently without overwriting grants", async () => {
    const before = await db.userGrant.findUnique({
      where: { userId_capabilityKey: { userId: accounts.deniedAdmin.id, capabilityKey: manage } },
    });
    await migrateCapability();
    await migrateCapability();
    for (const key of ["admin", "superadmin"])
      expect(
        await db.roleCapability.count({ where: { role: { key }, capabilityKey: manage } }),
      ).toBe(1);
    for (const key of ["manager", "agent"])
      expect(
        await db.roleCapability.count({ where: { role: { key }, capabilityKey: manage } }),
      ).toBe(0);
    expect(
      await db.userGrant.findUnique({
        where: { userId_capabilityKey: { userId: accounts.deniedAdmin.id, capabilityKey: manage } },
      }),
    ).toEqual(before);
  });
  test("reads only Managers with authorized administrative sessions and a bounded private contract", async () => {
    expect((await get(null)).status).toBe(401);
    for (const name of ["manager", "agent", "deniedAdmin"]) {
      expect((await get(name)).status).toBe(403);
      expect((await put(name, accounts.target.id)).status).toBe(403);
    }
    for (const role of ["admin", "superadmin", "agent"])
      for (const actor of ["admin", "superadmin"]) {
        expect((await get(actor, accounts[role].id)).status).toBe(403);
        expect((await put(actor, accounts[role].id)).status).toBe(403);
      }
    expect((await get("admin", randomUUID())).status).toBe(404);
    expect((await put("admin", randomUUID())).status).toBe(404);
    expect((await get("admin", "invalid-id")).status).toBe(400);
    const response = await get("admin");
    expect(response.headers.get("cache-control")).toBe("no-store");
    const value = await response.json();
    expect(value).toMatchObject({
      userId: accounts.target.id,
      displayName: accounts.target.displayName,
      email: accounts.target.email,
      status: "ACTIVE",
      capabilityKey: schema,
      roleDefault: true,
      override: "DEFAULT",
      effective: true,
      grantCreatedAt: null,
      grantUpdatedAt: null,
    });
    expect(Object.keys(value).sort()).toEqual(
      [
        "userId",
        "displayName",
        "email",
        "status",
        "createdAt",
        "updatedAt",
        "capabilityKey",
        "roleDefault",
        "override",
        "effective",
        "grantCreatedAt",
        "grantUpdatedAt",
      ].sort(),
    );
    const list = await (
      await fetch(url + "/api/v1/admin/users?pageSize=100", { headers: headers("admin") })
    ).json();
    expect(
      list.items.filter((r) => r.canManagePropertySchemaGrant).every((r) => r.role === "manager"),
    ).toBe(true);
    expect(list.items.find((r) => r.id === accounts.target.id)?.canManagePropertySchemaGrant).toBe(
      true,
    );
  });
  test("denies and restores schema access immediately using the same session without touching links or other grants", async () => {
    const target = accounts.target;
    const before = await db.internalUser.findUnique({ where: { id: target.id } });
    const session = await auth.getSession(tokens.target);
    const token = await db.identityToken.create({
      data: {
        userId: target.id,
        purpose: "PASSWORD_RESET",
        tokenDigest: randomBytes(32),
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await db.userGrant.create({
      data: { userId: target.id, capabilityKey: "fixture.unrelated", effect: "ALLOW" },
    });
    expect((await schemaRequest("target", "property-types")).status).toBe(200);
    const type = await (await schemaRequest("target", "property-types", typeBody())).json();
    const attribute = {
      key: "fixture-" + randomUUID(),
      labelTh: "ข้อมูลทดสอบ",
      labelEn: "Grant test",
      dataType: "BOOLEAN",
      propertyTypeIds: [type.id],
    };
    const definition = await (
      await schemaRequest("target", "attribute-definitions", attribute)
    ).json();
    const denied = await put("admin", target.id);
    expect(denied.status).toBe(204);
    expect(denied.headers.get("cache-control")).toBe("no-store");
    expect(await denied.text()).toBe("");
    const stored = await grant(target.id);
    expect(stored.effect).toBe("DENY");
    expect(stored.createdAt).toBeInstanceOf(Date);
    expect(stored.updatedAt).toBeInstanceOf(Date);
    const state = await (await get("admin")).json();
    expect(state).toMatchObject({
      roleDefault: true,
      override: "DENY",
      effective: false,
      grantCreatedAt: stored.createdAt.toISOString(),
      grantUpdatedAt: stored.updatedAt.toISOString(),
    });
    expect((await schemaRequest("target", "property-types")).status).toBe(403);
    expect((await schemaRequest("target", "property-types", typeBody())).status).toBe(403);
    expect((await schemaRequest("target", "attribute-definitions")).status).toBe(403);
    expect(
      (
        await schemaRequest("target", "attribute-definitions", {
          ...attribute,
          key: "fixture-" + randomUUID(),
        })
      ).status,
    ).toBe(403);
    const base = url + "/api/v1/admin/attribute-definitions/" + definition.id;
    expect(
      (
        await fetch(base, {
          method: "PUT",
          headers: { ...headers("target"), "content-type": "application/json" },
          body: JSON.stringify({
            expectedVersion: 1,
            snapshot: { labelTh: "แก้ไข", labelEn: "Edited", propertyTypeIds: [type.id] },
          }),
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await fetch(base + "/deprecate", {
          method: "POST",
          headers: { ...headers("target"), "content-type": "application/json" },
          body: JSON.stringify({ expectedVersion: 1 }),
        })
      ).status,
    ).toBe(403);
    expect(
      (await fetch(url + "/api/v1/admin/auth/session", { headers: headers("target") })).status,
    ).toBe(200);
    expect((await db.session.findUnique({ where: { id: session.id } })).revokedAt).toBeNull();
    expect(await db.identityToken.findUnique({ where: { id: token.id } })).toEqual(token);
    expect(await users.hasCapability(target.id, "fixture.unrelated")).toBe(true);
    const updated = await db.internalUser.findUnique({ where: { id: target.id } });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime());
    expect({ ...updated, updatedAt: before.updatedAt }).toEqual(before);
    expect((await put("admin", target.id)).status).toBe(204);
    expect(await grant(target.id)).toEqual(stored);
    expect((await db.internalUser.findUnique({ where: { id: target.id } })).updatedAt).toEqual(
      updated.updatedAt,
    );
    expect(await audits(target.id)).toHaveLength(1);
    expect((await put("superadmin", target.id, "DEFAULT", "DENY")).status).toBe(204);
    expect(await grant(target.id)).toBeNull();
    expect((await (await get("admin")).json()).effective).toBe(true);
    expect((await schemaRequest("target", "property-types")).status).toBe(200);
    expect((await schemaRequest("target", "property-types", typeBody())).status).toBe(201);
    expect(
      (await fetch(url + "/api/v1/admin/auth/session", { headers: headers("target") })).status,
    ).toBe(200);
    const events = await audits(target.id);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      actorId: accounts.admin.id,
      actorRoleKey: "admin",
      capabilityKey: manage,
      targetRoleKey: "manager",
      result: "SUCCEEDED",
      safeChanges: { capabilityKey: schema, grant: { from: "DEFAULT", to: "DENY" } },
    });
    expect(events[1].safeChanges.grant).toEqual({ from: "DENY", to: "DEFAULT" });
  });
  test("preconfigures invited and disabled Managers while preserving account status and identity links", async () => {
    for (const name of ["invited", "disabled"]) {
      const target = accounts[name];
      const before = await db.internalUser.findUnique({ where: { id: target.id } });
      const link = await db.identityToken.create({
        data: {
          userId: target.id,
          purpose: name === "invited" ? "INVITATION" : "PASSWORD_RESET",
          tokenDigest: randomBytes(32),
          expiresAt: new Date(Date.now() + 60000),
        },
      });
      const response = await get("admin", target.id);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        roleDefault: true,
        effective: false,
        status: before.status,
      });
      expect((await put("admin", target.id)).status).toBe(204);
      expect((await db.internalUser.findUnique({ where: { id: target.id } })).status).toBe(
        before.status,
      );
      expect(await db.identityToken.findUnique({ where: { id: link.id } })).toEqual(link);
      expect((await put("admin", target.id, "DEFAULT", "DENY")).status).toBe(204);
    }
  });
  test("handles legacy ALLOW only as existing state and rejects arbitrary capabilities or client attribution", async () => {
    const target = await account("legacy");
    await db.userGrant.create({
      data: { userId: target.id, capabilityKey: schema, effect: "ALLOW" },
    });
    expect((await (await get("admin", target.id)).json()).override).toBe("ALLOW");
    for (const extra of [
      { mode: "ALLOW" },
      { mode: "invalid" },
      { expectedOverride: "invalid" },
      { capabilityKey: "user.role.manage" },
      { actorId: accounts.superadmin.id },
      { effect: "ALLOW" },
    ])
      expect((await put("admin", target.id, "DENY", "ALLOW", extra)).status).toBe(400);
    expect(
      (
        await fetch(endpoint(target.id), {
          method: "PUT",
          headers: { ...headers("admin"), "content-type": "text/plain" },
          body: "{}",
        })
      ).status,
    ).toBe(415);
    expect((await put("admin", target.id, "DEFAULT", "ALLOW")).status).toBe(204);
    expect(await grant(target.id)).toBeNull();
    expect((await put("admin", target.id, "DENY", "ALLOW")).status).toBe(409);
    expect(await grant(target.id)).toBeNull();
  });
  test("serializes same-mode retries and refuses an opposing stale override without duplicate audit", async () => {
    const target = await account("race");
    const results = await Promise.all(["admin", "superadmin"].map((name) => put(name, target.id)));
    expect(results.map((r) => r.status)).toEqual([204, 204]);
    expect(await audits(target.id)).toHaveLength(1);
    expect((await put("admin", target.id, "DEFAULT", "DEFAULT")).status).toBe(409);
    expect((await grant(target.id)).effect).toBe("DENY");
    const [restore, retry] = await Promise.all([
      put("admin", target.id, "DEFAULT", "DENY"),
      put("superadmin", target.id, "DENY", "DENY"),
    ]);
    expect(restore.status).toBe(204);
    expect([204, 409]).toContain(retry.status);
    expect(await grant(target.id)).toBeNull();
    expect(await audits(target.id)).toHaveLength(2);
  });
  test("serializes revocation after a schema write already holds the Manager account lock", async () => {
    const target = await account("inflight");
    const enter = Promise.withResolvers(),
      release = Promise.withResolvers();
    const original = users.roleWithCapability.bind(users);
    let intercepted = false;
    const spy = vi.spyOn(users, "roleWithCapability").mockImplementation(async (id, key) => {
      const result = await original(id, key);
      if (id === target.id && key === schema && !intercepted) {
        intercepted = true;
        enter.resolve();
        await release.promise;
      }
      return result;
    });
    try {
      const write = schemaRequest("inflight", "property-types", typeBody());
      await enter.promise;
      let completed = false;
      const revoke = put("admin", target.id).then((r) => {
        completed = true;
        return r;
      });
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(completed).toBe(false);
      release.resolve();
      expect((await write).status).toBe(201);
      expect((await revoke).status).toBe(204);
      expect((await schemaRequest("inflight", "property-types", typeBody())).status).toBe(403);
    } finally {
      release.resolve();
      spy.mockRestore();
    }
  });
  test("rechecks target role when grant management races with a role change", async () => {
    const target = await account("roleRace");
    const [permission, role] = await Promise.all([
      put("admin", target.id),
      fetch(url + "/api/v1/admin/users/" + target.id + "/role", {
        method: "PATCH",
        headers: { ...headers("superadmin"), "content-type": "application/json" },
        body: JSON.stringify({ role: "agent" }),
      }),
    ]);
    expect(role.status).toBe(204);
    expect([204, 403]).toContain(permission.status);
    expect((await get("admin", target.id)).status).toBe(403);
    const events = await audits(target.id);
    expect(events).toHaveLength(permission.status === 204 ? 1 : 0);
    expect(events.every((e) => e.targetRoleKey === "manager")).toBe(true);
  });
  test("includes grant changes in the administrative audit scope without leaking payloads or broadening Manager scope", async () => {
    const target = await account("audit");
    expect((await put("admin", target.id)).status).toBe(204);
    const event = (await audits(target.id))[0];
    let found;
    for (let page = 1; page <= 10 && !found; page++) {
      const response = await fetch(url + "/api/v1/admin/audit-events?pageSize=100&page=" + page, {
        headers: headers("admin"),
      });
      expect(response.status).toBe(200);
      const data = await response.json();
      found = data.items.find((e) => e.id === event.id);
      if (page >= data.totalPages) break;
    }
    expect(found).toMatchObject({
      actorDisplayName: accounts.admin.displayName,
      targetDisplayName: target.displayName,
      action: "user.grant.changed",
    });
    expect(found).not.toHaveProperty("safeChanges");
    expect(found).not.toHaveProperty("email");
  });
  test("rolls back both grant writes and resets on audit failure and rejects revoked actor sessions", async () => {
    const target = await account("rollback");
    const session = await auth.getSession(tokens.admin);
    const before = await db.internalUser.findUnique({ where: { id: target.id } });
    const command = {
      actorId: accounts.admin.id,
      actorSessionId: session.id,
      userId: target.id,
      mode: "DENY",
      expectedOverride: "DEFAULT",
      correlationId: "invalid-uuid",
    };
    await expect(users.changePropertySchemaGrant(command)).rejects.toThrow();
    expect(await grant(target.id)).toBeNull();
    expect(await db.internalUser.findUnique({ where: { id: target.id } })).toEqual(before);
    expect((await put("admin", target.id)).status).toBe(204);
    const denied = await grant(target.id);
    const after = await db.internalUser.findUnique({ where: { id: target.id } });
    await expect(
      users.changePropertySchemaGrant({ ...command, mode: "DEFAULT", expectedOverride: "DENY" }),
    ).rejects.toThrow();
    expect(await grant(target.id)).toEqual(denied);
    expect(await db.internalUser.findUnique({ where: { id: target.id } })).toEqual(after);
    expect(await audits(target.id)).toHaveLength(1);
    await expect(users.changePropertySchemaGrant({ ...command, mode: "ALLOW" })).resolves.toBe(
      "invalid-input",
    );
    const login = await auth.login({ email: accounts.admin.email, password });
    const revoked = await auth.getSession(login.token);
    await db.session.update({ where: { id: revoked.id }, data: { revokedAt: new Date() } });
    expect(
      (await fetch(endpoint(target.id), { headers: { authorization: "Bearer " + login.token } }))
        .status,
    ).toBe(401);
    await expect(
      users.changePropertySchemaGrant({
        ...command,
        actorSessionId: revoked.id,
        mode: "DEFAULT",
        expectedOverride: "DENY",
        correlationId: randomUUID(),
      }),
    ).resolves.toBe("invalid-session");
    expect(await grant(target.id)).toEqual(denied);
  });
});
