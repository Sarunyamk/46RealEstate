import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { ACCOUNT_LINK_DELIVERY } from "../dist/modules/user/interfaces/account-link-delivery.interface.js";
import { ACCOUNT_STATUS_CAPABILITY } from "../dist/modules/user/user.constants.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";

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

    await prisma.capability.create({ data: { key: ACCOUNT_STATUS_CAPABILITY } });
    for (const key of ["superadmin", "admin", "manager", "agent"]) {
      const hasCapability = key === "superadmin" || key === "admin";
      const role = await prisma.role.create({
        data: {
          key,
          ...(hasCapability && {
            roleCapabilities: { create: { capabilityKey: ACCOUNT_STATUS_CAPABILITY } },
          }),
        },
      });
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
});
