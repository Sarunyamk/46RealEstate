import { randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AUDIT_EVENTS_READ_CAPABILITY } from "../dist/modules/audit/audit.constants.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { ACCOUNT_LINK_DELIVERY } from "../dist/modules/user/interfaces/account-link-delivery.interface.js";
import {
  ACCOUNT_CREATE_CAPABILITY,
  ACCOUNT_ROLE_CAPABILITY,
  ACCOUNT_STATUS_CAPABILITY,
  USER_LIST_CAPABILITY,
} from "../dist/modules/user/user.constants.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";
import { ensureInternalRole } from "./fixtures/internal-role.mjs";

const password = "existing account status fixture password";

describe.skipIf(!process.env.TEST_DATABASE_URL)("account status through UserModule", () => {
  let app;
  let prisma;
  let users;
  let auth;
  let inbox;
  let passwordHash;
  let apiUrl;
  const roleIds = {};

  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    apiUrl = await app.getUrl();
    prisma = app.get(PrismaService).client;
    users = app.get(UserService);
    auth = app.get(AuthService);
    inbox = app.get(ACCOUNT_LINK_DELIVERY);
    passwordHash = await app.get(PASSWORD_HASHER).hash(password);

    const administrativeCapabilities = [
      ACCOUNT_CREATE_CAPABILITY,
      ACCOUNT_ROLE_CAPABILITY,
      ACCOUNT_STATUS_CAPABILITY,
      AUDIT_EVENTS_READ_CAPABILITY,
      USER_LIST_CAPABILITY,
    ];
    await prisma.capability.createMany({
      data: administrativeCapabilities.map((key) => ({ key })),
      skipDuplicates: true,
    });
    for (const key of ["superadmin", "admin", "manager", "agent"]) {
      const hasCapability = key === "superadmin" || key === "admin";
      const role = await ensureInternalRole(prisma, key);
      if (hasCapability) {
        await prisma.roleCapability.createMany({
          data: administrativeCapabilities.map((capabilityKey) => ({
            roleId: role.id,
            capabilityKey,
          })),
          skipDuplicates: true,
        });
      }
      roleIds[key] = role.id;
    }
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function createUser(role, status = "ACTIVE", hasPassword = status !== "INVITED") {
    return prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Account status fixture",
        roleId: roleIds[role],
        status,
        passwordHash: hasPassword ? passwordHash : null,
      },
    });
  }

  function change(actor, target, status, correlationId = randomUUID()) {
    return users.changeAccountStatus({
      actorId: actor.id,
      userId: target.id,
      status,
      correlationId,
    });
  }

  async function openResetLink(user) {
    await users.requestPasswordReset({ email: user.email, correlationId: randomUUID() });
    const { url } = inbox.take(user.email, "PASSWORD_RESET");
    return new URLSearchParams(new URL(url).hash.slice(1)).get("token");
  }

  async function patchStatus(userId, token, body, contentType = "application/json") {
    return fetch(`${apiUrl}/api/v1/admin/users/${userId}/status`, {
      method: "PATCH",
      headers: {
        "content-type": contentType,
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });
  }

  function getUsers(token, query = "") {
    return fetch(`${apiUrl}/api/v1/admin/users${query}`, {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });
  }

  function patchRole(userId, token, role) {
    return fetch(`${apiUrl}/api/v1/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ role }),
    });
  }

  function getAuditEvents(token) {
    return fetch(`${apiUrl}/api/v1/admin/audit-events?pageSize=100`, {
      headers: { authorization: `Bearer ${token}` },
    });
  }

  function postAccount(token, body, contentType = "application/json") {
    return fetch(`${apiUrl}/api/v1/admin/users`, {
      method: "POST",
      headers: { "content-type": contentType, ...(token && { authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    });
  }

  test("creates one invited account for a canonical email without sending an invitation", async () => {
    const firstAdmin = await createUser("admin");
    const secondAdmin = await createUser("admin");
    const first = await auth.login({ email: firstAdmin.email, password });
    const second = await auth.login({ email: secondAdmin.email, password });
    const email = `${randomUUID()}@example.test`;
    const input = { email, displayName: "  New agent  ", role: "agent" };
    const results = await Promise.all([
      postAccount(first.token, { ...input, email: ` ${email.toUpperCase()} ` }),
      postAccount(second.token, input),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    const created = results.find(({ status }) => status === 201);
    expect(created.headers.get("cache-control")).toBe("no-store");
    const { id } = await created.json();
    expect(await prisma.internalUser.findUniqueOrThrow({ where: { id } })).toMatchObject({
      email,
      displayName: "New agent",
      roleId: roleIds.agent,
      status: "INVITED",
      passwordHash: null,
    });
    expect(await prisma.identityToken.count({ where: { userId: id } })).toBe(0);
    expect(inbox.take(email, "INVITATION")).toBeUndefined();
    const audit = await prisma.auditEvent.findMany({ where: { targetId: id } });
    expect(audit).toHaveLength(1);
    expect(audit[0]).toMatchObject({
      action: "user.account.created",
      capabilityKey: ACCOUNT_CREATE_CAPABILITY,
      correlationId: created.headers.get("x-correlation-id"),
      safeChanges: { role: "agent", status: "INVITED" },
    });
    expect([firstAdmin.id, secondAdmin.id]).toContain(audit[0].actorId);
  });

  test("enforces account creation capability and role scope in the list and write endpoint", async () => {
    const admin = await createUser("admin");
    const superadmin = await createUser("superadmin");
    const manager = await createUser("manager");
    const [adminLogin, superadminLogin, managerLogin] = await Promise.all(
      [admin, superadmin, manager].map(({ email }) => auth.login({ email, password })),
    );
    const input = {
      email: `${randomUUID()}@example.test`,
      displayName: "Admin fixture",
      role: "admin",
    };
    expect(
      (await getUsers(adminLogin.token).then((response) => response.json())).creatableRoles,
    ).toEqual(["manager", "agent"]);
    expect(
      (await getUsers(superadminLogin.token).then((response) => response.json())).creatableRoles,
    ).toEqual(["admin", "manager", "agent"]);
    expect((await postAccount(undefined, input)).status).toBe(401);
    expect((await postAccount(adminLogin.token, input, "text/plain")).status).toBe(415);
    expect((await postAccount(adminLogin.token, input)).status).toBe(403);
    expect(
      (await postAccount(superadminLogin.token, { ...input, role: "superadmin" })).status,
    ).toBe(400);
    expect(
      (await postAccount(superadminLogin.token, { ...input, password: "ignored" })).status,
    ).toBe(400);
    // A grant cannot expand the role-specific scope.
    await prisma.userGrant.create({
      data: { userId: manager.id, capabilityKey: ACCOUNT_CREATE_CAPABILITY, effect: "ALLOW" },
    });
    expect((await postAccount(managerLogin.token, { ...input, role: "agent" })).status).toBe(403);
    expect((await postAccount(superadminLogin.token, input)).status).toBe(201);
    await prisma.userGrant.create({
      data: { userId: admin.id, capabilityKey: ACCOUNT_CREATE_CAPABILITY, effect: "DENY" },
    });
    expect(
      (await getUsers(adminLogin.token).then((response) => response.json())).creatableRoles,
    ).toEqual([]);
    expect((await postAccount(adminLogin.token, { ...input, role: "agent" })).status).toBe(403);
  });

  test("rolls back account creation if the Audit Event cannot be written", async () => {
    const admin = await createUser("admin");
    const { token } = await auth.login({ email: admin.email, password });
    const session = await auth.getSession(token);
    const email = `${randomUUID()}@example.test`;
    await expect(
      users.createBackOfficeAccount({
        actorId: admin.id,
        actorSessionId: session.id,
        email,
        role: "manager",
        displayName: "Rolled back account",
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    expect(await prisma.internalUser.findUnique({ where: { email } })).toBeNull();
  });

  test("GET lists only staff for Admin and includes privileged accounts for Superadmin", async () => {
    const admin = await createUser("admin");
    const superadmin = await createUser("superadmin");
    const manager = await createUser("manager");
    const invitedAgent = await createUser("agent", "INVITED");
    const adminLogin = await auth.login({ email: admin.email, password });
    const superadminLogin = await auth.login({ email: superadmin.email, password });

    const response = await getUsers(adminLogin.token, "?pageSize=100");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const page = await response.json();
    expect(page).toMatchObject({
      page: 1,
      pageSize: 100,
    });
    expect(page.totalItems).toBeGreaterThanOrEqual(page.items.length);
    expect(page.totalPages).toBe(Math.ceil(page.totalItems / page.pageSize));
    expect(page.hasNextPage).toBe(page.totalPages > 1);
    expect(page.items.map(({ id }) => id)).toEqual(
      expect.arrayContaining([manager.id, invitedAgent.id]),
    );
    expect(page.items.every(({ role }) => role === "manager" || role === "agent")).toBe(true);
    expect(page.items.find(({ id }) => id === manager.id)).toMatchObject({
      id: manager.id,
      email: manager.email,
      displayName: manager.displayName,
      status: "ACTIVE",
      role: "manager",
      createdAt: manager.createdAt.toISOString(),
      updatedAt: manager.updatedAt.toISOString(),
      availableStatus: "DISABLED",
      availableRoles: ["agent"],
    });
    expect(page.items).toContainEqual(
      expect.objectContaining({ id: invitedAgent.id, status: "INVITED" }),
    );

    const all = await getUsers(superadminLogin.token, "?pageSize=100");
    expect(all.status).toBe(200);
    const allAccounts = await all.json();
    expect(allAccounts.totalItems).toBeGreaterThan(page.totalItems);
    expect(allAccounts.items.map(({ id }) => id)).toEqual(
      expect.arrayContaining([admin.id, superadmin.id, manager.id, invitedAgent.id]),
    );
    expect(allAccounts.items.find(({ id }) => id === admin.id)?.availableRoles).toEqual([
      "manager",
      "agent",
    ]);
    expect(allAccounts.items.find(({ id }) => id === superadmin.id)).not.toHaveProperty(
      "availableRoles",
    );
  });

  test("GET filters invitations and paginates ties in a stable order for Admin", async () => {
    const admin = await createUser("admin");
    const first = await createUser("manager", "INVITED");
    const second = await createUser("agent", "INVITED");
    const newest = await createUser("agent", "ACTIVE");
    const hidden = await createUser("admin", "INVITED");
    await prisma.internalUser.updateMany({
      where: { id: { in: [first.id, second.id, newest.id, hidden.id] } },
      data: { createdAt: new Date("2099-01-01T00:00:00.000Z") },
    });
    const { token } = await auth.login({ email: admin.email, password });
    const query = "?status=INVITED&pageSize=1&page=";
    const firstPage = await (await getUsers(token, query + "1")).json();
    const secondPage = await (await getUsers(token, query + "2")).json();
    expect(firstPage).toMatchObject({
      page: 1,
      pageSize: 1,
      hasNextPage: true,
      totalPages: firstPage.totalItems,
    });
    expect(secondPage).toMatchObject({ page: 2, pageSize: 1, totalPages: secondPage.totalItems });
    expect([...firstPage.items, ...secondPage.items].map(({ id }) => id)).toEqual(
      [first.id, second.id].sort().reverse(),
    );
    const largerPage = await (await getUsers(token, "?status=INVITED&pageSize=2")).json();
    expect(largerPage.totalPages).toBe(Math.ceil(largerPage.totalItems / 2));
    const beyondLast = await (await getUsers(token, query + "1000")).json();
    expect(beyondLast).toMatchObject({ items: [], hasNextPage: false });

    const disabled = await (await getUsers(token, "?status=DISABLED")).json();
    expect(disabled.items.every(({ status }) => status === "DISABLED")).toBe(true);
    expect(disabled.totalItems).toBeGreaterThanOrEqual(disabled.items.length);
    expect(disabled.totalPages).toBe(Math.ceil(disabled.totalItems / disabled.pageSize));
    if (disabled.totalItems === 0) expect(disabled.items).toEqual([]);
  });

  test("GET identifies eligible transitions and PATCH checks the current capability", async () => {
    const admin = await createUser("admin");
    const superadmin = await createUser("superadmin");
    const active = await createUser("manager");
    const invited = await createUser("agent", "INVITED");
    const disabled = await createUser("agent", "DISABLED");
    const neverActivated = await createUser("agent", "DISABLED", false);
    const adminLogin = await auth.login({ email: admin.email, password });
    const superadminLogin = await auth.login({ email: superadmin.email, password });

    async function statusChoices(token) {
      const response = await getUsers(token, "?pageSize=100");
      expect(response.status).toBe(200);
      const { items } = await response.json();
      return Object.fromEntries(items.map(({ id, availableStatus }) => [id, availableStatus]));
    }

    const staff = await statusChoices(adminLogin.token);
    expect(staff).toMatchObject({
      [active.id]: "DISABLED",
      [invited.id]: undefined,
      [disabled.id]: "ACTIVE",
      [neverActivated.id]: undefined,
    });
    expect(staff[admin.id]).toBeUndefined();
    const all = await statusChoices(superadminLogin.token);
    expect(all).toMatchObject({ [admin.id]: "DISABLED", [superadmin.id]: undefined });

    await prisma.userGrant.create({
      data: { userId: admin.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "DENY" },
    });
    expect(
      (await patchStatus(active.id, adminLogin.token, { status: staff[active.id] })).status,
    ).toBe(403);
    expect(
      Object.values(await statusChoices(adminLogin.token)).every((status) => status === undefined),
    ).toBe(true);
  });

  test("GET requires an active session, read capability and an authorized role", async () => {
    const admin = await createUser("admin");
    const manager = await createUser("manager");
    const adminLogin = await auth.login({ email: admin.email, password });
    const managerLogin = await auth.login({ email: manager.email, password });
    expect((await getUsers()).status).toBe(401);
    await prisma.userGrant.createMany({
      data: [
        { userId: manager.id, capabilityKey: USER_LIST_CAPABILITY, effect: "ALLOW" },
        { userId: admin.id, capabilityKey: USER_LIST_CAPABILITY, effect: "DENY" },
      ],
    });
    expect((await getUsers(managerLogin.token)).status).toBe(403);
    expect((await getUsers(adminLogin.token)).status).toBe(403);
    await auth.logout(adminLogin.token);
    expect((await getUsers(adminLogin.token)).status).toBe(401);
  });

  test("GET rejects unsupported filters, non-integers, duplicate values and unbounded pages", async () => {
    const admin = await createUser("admin");
    const { token } = await auth.login({ email: admin.email, password });
    for (const query of [
      "status=ARCHIVED",
      "status=ACTIVE&status=DISABLED",
      "page=1.5",
      "page=0",
      "page=1001",
      "pageSize=101",
      "role=admin",
    ]) {
      const result = await getUsers(token, `?${query}`);
      expect(result.status, query).toBe(400);
      expect(await result.json()).toMatchObject({ code: "INVALID_REQUEST", status: 400 });
    }
  });

  test("PATCH uses the authenticated actor and handles repeat requests through HTTP", async () => {
    const actor = await createUser("admin");
    const target = await createUser("agent");
    const { token } = await auth.login({ email: actor.email, password });
    const targetLogin = await auth.login({ email: target.email, password });

    const disabled = await patchStatus(target.id, token, { status: "DISABLED" });
    expect(disabled.status).toBe(204);
    expect(await disabled.text()).toBe("");
    expect(disabled.headers.get("cache-control")).toBe("no-store");
    expect((await patchStatus(target.id, token, { status: "DISABLED" })).status).toBe(204);
    expect((await patchStatus(target.id, token, { status: "ACTIVE" })).status).toBe(204);
    await expect(auth.getSession(targetLogin.token)).resolves.toBeNull();
    await expect(auth.login({ email: target.email, password })).resolves.toMatchObject({
      authenticated: true,
    });
    const events = await prisma.auditEvent.findMany({
      where: { targetId: target.id, actorId: actor.id },
    });
    expect(events).toHaveLength(2);
    expect(events).toContainEqual(
      expect.objectContaining({
        action: "user.deactivated",
        correlationId: disabled.headers.get("x-correlation-id"),
      }),
    );
  });

  test("PATCH rejects missing, revoked and expired sessions and denies unprivileged roles", async () => {
    const target = await createUser("agent");
    const manager = await createUser("manager");
    const admin = await createUser("admin");
    const managerSession = await auth.login({ email: manager.email, password });
    const adminSession = await auth.login({ email: admin.email, password });
    const body = { status: "DISABLED" };

    expect((await patchStatus(target.id, undefined, body)).status).toBe(401);
    expect((await patchStatus(target.id, managerSession.token, body)).status).toBe(403);
    expect((await patchStatus(randomUUID(), managerSession.token, body)).status).toBe(403);
    await auth.logout(adminSession.token);
    expect((await patchStatus(target.id, adminSession.token, body)).status).toBe(401);

    const expired = await auth.login({ email: admin.email, password });
    await prisma.session.updateMany({
      where: { userId: admin.id, revokedAt: null },
      data: { createdAt: new Date(Date.now() - 60_000), expiresAt: new Date(Date.now() - 1000) },
    });
    expect((await patchStatus(target.id, expired.token, body)).status).toBe(401);
  });

  test("PATCH validates the request and reports protected, missing and invited accounts", async () => {
    const admin = await createUser("admin");
    const superadmin = await createUser("superadmin");
    const target = await createUser("agent");
    const invited = await createUser("agent", "INVITED");
    const { token } = await auth.login({ email: admin.email, password });
    const body = { status: "DISABLED" };

    expect((await patchStatus("invalid-id", token, body)).status).toBe(400);
    expect((await patchStatus(target.id, token, { status: "INVITED" })).status).toBe(400);
    expect((await patchStatus(target.id, token, { ...body, actorId: superadmin.id })).status).toBe(
      400,
    );
    expect((await patchStatus(target.id, token, body, "text/plain")).status).toBe(415);
    expect((await patchStatus(superadmin.id, token, body)).status).toBe(403);
    expect((await patchStatus(randomUUID(), token, body)).status).toBe(404);
    const conflict = await patchStatus(invited.id, token, body);
    expect(conflict.status).toBe(409);
    expect(conflict.headers.get("content-type")).toContain("application/problem+json");
    expect(await conflict.json()).toMatchObject({ code: "CONFLICT", status: 409 });
  });

  test("deactivates and reactivates a Manager with a fresh login and Audit Events", async () => {
    const actor = await createUser("admin");
    const target = await createUser("manager");
    const login = await auth.login({ email: target.email, password });
    expect(login.authenticated).toBe(true);
    const resetToken = await openResetLink(target);

    await expect(change(actor, target, "DISABLED")).resolves.toBe("changed");
    await expect(auth.getSession(login.token)).resolves.toBeNull();
    await expect(auth.login({ email: target.email, password })).resolves.toMatchObject({
      authenticated: false,
    });
    await expect(change(actor, target, "ACTIVE")).resolves.toBe("changed");
    await expect(auth.getSession(login.token)).resolves.toBeNull();
    await expect(
      users.resetPassword({ token: resetToken, password, correlationId: randomUUID() }),
    ).resolves.toBe("invalid-link");
    await expect(auth.login({ email: target.email, password })).resolves.toMatchObject({
      authenticated: true,
    });
    const updated = await prisma.internalUser.findUniqueOrThrow({ where: { id: target.id } });
    expect(updated).toMatchObject({ createdAt: target.createdAt, passwordHash, status: "ACTIVE" });
    expect(updated.updatedAt.getTime()).toBeGreaterThan(target.updatedAt.getTime());
    const audit = await prisma.auditEvent.findMany({
      where: { actorId: actor.id, targetId: target.id },
      orderBy: { action: "asc" },
    });
    expect(audit).toMatchObject([
      {
        action: "user.deactivated",
        actorRoleKey: "admin",
        capabilityKey: ACCOUNT_STATUS_CAPABILITY,
        result: "SUCCEEDED",
        safeChanges: { status: { from: "ACTIVE", to: "DISABLED" } },
      },
      {
        action: "user.reactivated",
        actorRoleKey: "admin",
        capabilityKey: ACCOUNT_STATUS_CAPABILITY,
        result: "SUCCEEDED",
        safeChanges: { status: { from: "DISABLED", to: "ACTIVE" } },
      },
    ]);
  });

  test("resolves role capabilities and per-user overrides for active accounts only", async () => {
    const admin = await createUser("admin");
    const manager = await createUser("manager");
    const agent = await createUser("agent");
    const invited = await createUser("admin", "INVITED");
    const disabled = await createUser("admin", "DISABLED");
    const hasCapability = (userId, key = ACCOUNT_STATUS_CAPABILITY) =>
      users.hasCapability(userId, key);

    await expect(hasCapability(admin.id)).resolves.toBe(true);
    await expect(hasCapability(manager.id)).resolves.toBe(false);
    await expect(hasCapability(admin.id, "unknown.capability")).resolves.toBe(false);
    await expect(hasCapability(randomUUID())).resolves.toBe(false);
    await expect(hasCapability(invited.id)).resolves.toBe(false);
    await expect(hasCapability(disabled.id)).resolves.toBe(false);

    await prisma.userGrant.createMany({
      data: [
        { userId: admin.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "DENY" },
        { userId: manager.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "ALLOW" },
        { userId: disabled.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "ALLOW" },
      ],
    });
    await expect(hasCapability(admin.id)).resolves.toBe(false);
    await expect(hasCapability(manager.id)).resolves.toBe(true);
    await expect(hasCapability(disabled.id)).resolves.toBe(false);
    await expect(change(manager, agent, "DISABLED")).resolves.toBe("forbidden");
  });

  test.each([
    ["admin", "admin", "forbidden"],
    ["admin", "superadmin", "forbidden"],
    ["manager", "agent", "forbidden"],
    ["agent", "manager", "forbidden"],
    ["superadmin", "superadmin", "forbidden"],
    ["superadmin", "admin", "changed"],
  ])("%s attempting to disable %s returns %s", async (actorRole, targetRole, expected) => {
    const actor = await createUser(actorRole);
    const target = await createUser(targetRole);
    await expect(change(actor, target, "DISABLED")).resolves.toBe(expected);
  });

  test("honors a capability denial and checks that the actor is still active", async () => {
    const actor = await createUser("admin");
    const disabledActor = await createUser("admin", "DISABLED");
    const target = await createUser("agent");
    await prisma.userGrant.create({
      data: { userId: actor.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "DENY" },
    });
    await expect(change(actor, target, "DISABLED")).resolves.toBe("forbidden");
    await expect(change(disabledActor, target, "DISABLED")).resolves.toBe("forbidden");
  });

  test("leaves invited and previously unactivated accounts out of this workflow", async () => {
    const actor = await createUser("admin");
    const invited = await createUser("agent", "INVITED");
    const disabled = await createUser("agent", "DISABLED", false);
    await expect(change(actor, invited, "DISABLED")).resolves.toBe("invalid-status");
    await expect(change(actor, invited, "ACTIVE")).resolves.toBe("invalid-status");
    await expect(change(actor, disabled, "ACTIVE")).resolves.toBe("invalid-status");
  });

  test("applies concurrent deactivation requests once", async () => {
    const actor = await createUser("admin");
    const target = await createUser("agent");
    const results = await Promise.all([
      change(actor, target, "DISABLED"),
      change(actor, target, "DISABLED"),
    ]);
    expect(results.sort()).toEqual(["changed", "unchanged"]);
    await expect(prisma.auditEvent.count({ where: { targetId: target.id } })).resolves.toBe(1);
  });

  test("rolls back the account status, session and reset-link revocations on audit failure", async () => {
    const actor = await createUser("admin");
    const target = await createUser("agent");
    const login = await auth.login({ email: target.email, password });
    const resetToken = await openResetLink(target);

    await expect(change(actor, target, "DISABLED", "invalid-uuid")).rejects.toThrow();
    await expect(auth.getSession(login.token)).resolves.not.toBeNull();
    await expect(
      users.resetPassword({ token: resetToken, password, correlationId: randomUUID() }),
    ).resolves.toBe("reset");
  });

  test("changes role once, revokes sessions and reset links, and keeps explicit denials", async () => {
    const actor = await createUser("admin");
    const target = await createUser("agent");
    const { token: actorToken } = await auth.login({ email: actor.email, password });
    const { token: targetToken } = await auth.login({ email: target.email, password });
    const resetToken = await openResetLink(target);
    await prisma.userGrant.createMany({
      data: [
        { userId: target.id, capabilityKey: USER_LIST_CAPABILITY, effect: "ALLOW" },
        { userId: target.id, capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "DENY" },
      ],
    });

    const page = await (await getUsers(actorToken, "?pageSize=100")).json();
    expect(page.items.find(({ id }) => id === target.id)?.availableRoles).toEqual(["manager"]);
    const responses = await Promise.all([
      patchRole(target.id, actorToken, "manager"),
      patchRole(target.id, actorToken, "manager"),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([204, 204]);
    await expect(auth.getSession(targetToken)).resolves.toBeNull();
    await expect(
      users.resetPassword({ token: resetToken, password, correlationId: randomUUID() }),
    ).resolves.toBe("invalid-link");
    const changed = await prisma.internalUser.findUniqueOrThrow({ where: { id: target.id } });
    expect(changed).toMatchObject({ status: "ACTIVE", roleId: roleIds.manager });
    expect(changed.updatedAt.getTime()).toBeGreaterThan(target.updatedAt.getTime());
    expect(await prisma.userGrant.findMany({ where: { userId: target.id } })).toMatchObject([
      { capabilityKey: ACCOUNT_STATUS_CAPABILITY, effect: "DENY" },
    ]);
    const history = await prisma.auditEvent.findMany({
      where: { targetId: target.id, action: "user.role.changed" },
    });
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      capabilityKey: ACCOUNT_ROLE_CAPABILITY,
      actorId: actor.id,
      targetRoleKey: "agent",
      safeChanges: { role: { from: "agent", to: "manager" } },
    });
    const auditPage = await (await getAuditEvents(actorToken)).json();
    expect(auditPage.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: history[0].id })]),
    );
  });

  test.each(["INVITED", "DISABLED"])(
    "preserves the %s status and closes old links on role change",
    async (status) => {
      const actor = await createUser("admin");
      const target = await createUser("agent", status);
      const { token } = await auth.login({ email: actor.email, password });
      const link = await prisma.identityToken.create({
        data: {
          userId: target.id,
          purpose: status === "INVITED" ? "INVITATION" : "PASSWORD_RESET",
          tokenDigest: randomBytes(32),
          expiresAt: new Date(Date.now() + 60_000),
        },
      });
      expect((await patchRole(target.id, token, "manager")).status).toBe(204);
      await expect(
        prisma.internalUser.findUniqueOrThrow({ where: { id: target.id } }),
      ).resolves.toMatchObject({
        status,
        roleId: roleIds.manager,
      });
      await expect(
        prisma.identityToken.findUniqueOrThrow({ where: { id: link.id } }),
      ).resolves.toMatchObject({
        revokedAt: expect.any(Date),
      });
    },
  );

  test("checks session, capability and both role boundaries before changing a role", async () => {
    const admin = await createUser("admin");
    const superadmin = await createUser("superadmin");
    const manager = await createUser("manager");
    const agent = await createUser("agent");
    const adminLogin = await auth.login({ email: admin.email, password });
    const superadminLogin = await auth.login({ email: superadmin.email, password });
    const managerLogin = await auth.login({ email: manager.email, password });
    await prisma.userGrant.create({
      data: { userId: manager.id, capabilityKey: ACCOUNT_ROLE_CAPABILITY, effect: "ALLOW" },
    });
    expect((await patchRole(agent.id, undefined, "manager")).status).toBe(401);
    expect((await patchRole(agent.id, adminLogin.token, "superadmin")).status).toBe(400);
    expect((await patchRole(agent.id, adminLogin.token, "admin")).status).toBe(403);
    expect((await patchRole(admin.id, adminLogin.token, "manager")).status).toBe(403);
    expect((await patchRole(superadmin.id, adminLogin.token, "manager")).status).toBe(403);
    expect((await patchRole(superadmin.id, superadminLogin.token, "manager")).status).toBe(403);
    expect((await patchRole(agent.id, managerLogin.token, "manager")).status).toBe(403);
    expect((await patchRole(randomUUID(), adminLogin.token, "manager")).status).toBe(404);
    await prisma.userGrant.create({
      data: { userId: admin.id, capabilityKey: ACCOUNT_ROLE_CAPABILITY, effect: "DENY" },
    });
    expect((await patchRole(agent.id, adminLogin.token, "manager")).status).toBe(403);
  });

  test("keeps a previously privileged account's audit events restricted after demotion", async () => {
    const superadmin = await createUser("superadmin");
    const admin = await createUser("admin");
    const { token: superadminToken } = await auth.login({ email: superadmin.email, password });
    const { token: adminToken } = await auth.login({ email: admin.email, password });
    const created = await postAccount(superadminToken, {
      displayName: "Former administrator fixture",
      email: `${randomUUID()}@example.test`,
      role: "admin",
    });
    expect(created.status).toBe(201);
    const { id } = await created.json();
    expect((await patchRole(id, superadminToken, "manager")).status).toBe(204);
    const limited = await (await getAuditEvents(adminToken)).json();
    const full = await (await getAuditEvents(superadminToken)).json();
    expect(limited.items.filter(({ targetId }) => targetId === id)).toEqual([]);
    expect(
      full.items
        .filter(({ targetId }) => targetId === id)
        .map(({ action }) => action)
        .sort(),
    ).toEqual(["user.account.created", "user.role.changed"]);
  });

  test("rolls back the role, grant and revocations if it cannot write the audit event", async () => {
    const admin = await createUser("admin");
    const target = await createUser("agent");
    const { token: adminToken } = await auth.login({ email: admin.email, password });
    const { token: targetToken } = await auth.login({ email: target.email, password });
    const adminSession = await auth.getSession(adminToken);
    const grant = await prisma.userGrant.create({
      data: { userId: target.id, capabilityKey: USER_LIST_CAPABILITY, effect: "ALLOW" },
    });
    const resetToken = await openResetLink(target);
    await expect(
      users.changeAccountRole({
        actorId: admin.id,
        actorSessionId: adminSession.id,
        userId: target.id,
        role: "manager",
        correlationId: "invalid-uuid",
      }),
    ).rejects.toThrow();
    await expect(
      prisma.internalUser.findUniqueOrThrow({ where: { id: target.id } }),
    ).resolves.toMatchObject({
      roleId: roleIds.agent,
    });
    await expect(
      prisma.userGrant.findUniqueOrThrow({
        where: { userId_capabilityKey: { userId: target.id, capabilityKey: grant.capabilityKey } },
      }),
    ).resolves.toMatchObject({ effect: "ALLOW" });
    await expect(auth.getSession(targetToken)).resolves.not.toBeNull();
    await expect(
      users.resetPassword({ token: resetToken, password, correlationId: randomUUID() }),
    ).resolves.toBe("reset");
  });
});
