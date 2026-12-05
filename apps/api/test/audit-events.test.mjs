import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AUDIT_EVENTS_READ_CAPABILITY as capabilityKey } from "../dist/modules/audit/audit.constants.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const password = "audit events fixture password";

describe.skipIf(!process.env.TEST_DATABASE_URL)("Audit Module over HTTP", () => {
  let app;
  let endpoint;
  let db;
  const accounts = {};
  const tokens = {};
  const events = {};

  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    endpoint = (await app.getUrl()) + "/api/v1/admin/audit-events";
    db = app.get(PrismaService).client;
    const auth = app.get(AuthService);
    const passwordHash = await app.get(PASSWORD_HASHER).hash(password);
    await db.capability.upsert({
      where: { key: capabilityKey },
      create: { key: capabilityKey },
      update: {},
    });
    for (const key of ["superadmin", "admin", "manager", "agent"]) {
      const role = await ensureInternalRole(db, key);
      // Give every role the capability to verify that role scope still rejects Agent.
      await db.roleCapability.upsert({
        where: { roleId_capabilityKey: { roleId: role.id, capabilityKey } },
        create: { roleId: role.id, capabilityKey },
        update: {},
      });
      const user = await db.internalUser.create({
        data: {
          roleId: role.id,
          status: "ACTIVE",
          displayName: `Audit fixture ${key}`,
          email: `${randomUUID()}@example.test`,
          passwordHash,
        },
      });
      accounts[key] = user;
      tokens[key] = (await auth.login({ email: user.email, password })).token;
    }

    async function record(name, action, target, actor = "superadmin", targetType = "InternalUser") {
      events[name] = await db.auditEvent.create({
        data: {
          action,
          targetType,
          actorId: accounts[actor].id,
          actorRoleKey: actor,
          targetId: accounts[target].id,
          targetRoleKey: target,
          result: "SUCCEEDED",
          correlationId: randomUUID(),
          occurredAt: new Date("2100-01-01T00:00:00Z"),
          safeChanges: { hidden: "private fixture value" },
        },
      });
    }
    await record("managerCreated", "user.account.created", "manager");
    await record("agentInvited", "user.invitation.issued", "agent", "admin");
    await record("adminCreated", "user.account.created", "admin");
    await record("staffReset", "user.password.reset", "manager", "manager");
    await record("managerAccepted", "user.invitation.accepted", "manager", "manager");
    await record("outside", "property.created", "manager", "manager", "Property");
    events.resetRequest = await db.auditEvent.create({
      data: {
        action: "user.password.reset.requested",
        targetType: "InternalUser",
        targetId: accounts.manager.id,
        result: "SUCCEEDED",
        correlationId: randomUUID(),
        occurredAt: new Date("2100-01-01T00:00:00Z"),
      },
    });
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function list(role, query = "") {
    return fetch(endpoint + query, {
      headers: role ? { authorization: `Bearer ${tokens[role]}` } : {},
    });
  }

  test("requires a session, capability and eligible role", async () => {
    expect((await list()).status).toBe(401);
    expect((await list("agent")).status).toBe(403);
    await db.userGrant.create({
      data: { userId: accounts.admin.id, capabilityKey, effect: "DENY" },
    });
    try {
      expect((await list("admin")).status).toBe(403);
    } finally {
      await db.userGrant.deleteMany({ where: { userId: accounts.admin.id, capabilityKey } });
    }
  });

  test("applies scope before pagination, with stable ordering and private metadata only", async () => {
    const response = await list("admin", "?pageSize=1");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const first = await response.json();
    const second = await (await list("admin", "?pageSize=1&page=2")).json();
    const expected = [events.managerCreated.id, events.agentInvited.id].sort().reverse();
    expect([first.items[0].id, second.items[0].id]).toEqual(expected);
    expect([...first.items, ...second.items]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: events.managerCreated.id,
          actorDisplayName: accounts.superadmin.displayName,
          targetDisplayName: accounts.manager.displayName,
        }),
        expect.objectContaining({
          id: events.agentInvited.id,
          actorDisplayName: accounts.admin.displayName,
          targetDisplayName: accounts.agent.displayName,
        }),
      ]),
    );
    expect(JSON.stringify([first, second])).not.toContain(accounts.agent.email);
    expect(first.totalItems).toBeGreaterThanOrEqual(2);
    expect(first.totalPages).toBe(first.totalItems);
    expect(first.items[0]).toMatchObject({
      occurredAt: "2100-01-01T00:00:00.000Z",
      createdAt: expect.any(String),
    });
    expect(first.items[0]).not.toHaveProperty("safeChanges");
    expect(JSON.stringify(first)).not.toContain("private fixture value");
    const ids = (await (await list("admin")).json()).items.map(({ id }) => id);
    for (const name of ["adminCreated", "staffReset", "managerAccepted", "outside"]) {
      expect(ids).not.toContain(events[name].id);
    }
    expect(
      await db.auditEvent.findFirst({
        where: {
          correlationId: response.headers.get("x-correlation-id"),
          action: "audit.events.viewed",
        },
      }),
    ).toMatchObject({ actorId: accounts.admin.id, actorRoleKey: "admin" });
  });

  test("lets Superadmin see account history and limits Manager to their own permitted events", async () => {
    const full = await (await list("superadmin")).json();
    const own = await (await list("manager")).json();
    expect(full.items.map(({ id }) => id)).toEqual(
      expect.arrayContaining([
        events.adminCreated.id,
        events.staffReset.id,
        events.managerAccepted.id,
      ]),
    );
    expect(full.items.map(({ id }) => id)).not.toContain(events.outside.id);
    expect(full.items.find(({ id }) => id === events.resetRequest.id)).toMatchObject({
      actorDisplayName: null,
      targetDisplayName: accounts.manager.displayName,
    });
    expect(own.items.map(({ id }) => id)).toEqual([events.managerAccepted.id]);
  });

  test("rejects repeated, out-of-range and unsupported query parameters", async () => {
    for (const query of ["?page=1&page=2", "?page=1001", "?pageSize=0", "?actorRole=superadmin"]) {
      expect((await list("admin", query)).status).toBe(400);
    }
  });
});
