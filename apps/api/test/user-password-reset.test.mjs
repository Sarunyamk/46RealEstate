import { createHash, randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { ACCOUNT_LINK_DELIVERY } from "../dist/modules/user/interfaces/account-link-delivery.interface.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { PASSWORD_HASHER } from "../dist/platform/password-hasher/interfaces/password-hasher.interface.js";

const oldPassword = "previous fixture passphrase";
const newPassword = "new fixture passphrase";

describe.skipIf(!process.env.TEST_DATABASE_URL)("password reset through UserModule", () => {
  let app;
  let prisma;
  let users;
  let auth;
  let inbox;
  let roleId;
  let oldPasswordHash;
  let apiUrl;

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
    roleId = (await prisma.role.create({ data: { key: randomUUID() } })).id;
    oldPasswordHash = await app.get(PASSWORD_HASHER).hash(oldPassword);
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function createUser(status = "ACTIVE") {
    return prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Password reset fixture",
        roleId,
        status,
        passwordHash: status === "ACTIVE" ? oldPasswordHash : null,
      },
    });
  }

  function digest(token) {
    return createHash("sha256").update(token, "ascii").digest();
  }

  async function requestLink(email) {
    const correlationId = randomUUID();
    await expect(users.requestPasswordReset({ email, correlationId })).resolves.toBe("accepted");
    const message = inbox.take(email.trim().toLowerCase(), "PASSWORD_RESET");
    const url = new URL(message.url);
    const token = new URLSearchParams(url.hash.slice(1)).get("token");
    return { token, url, correlationId, expiresAt: message.expiresAt };
  }

  function redeem(token, password = newPassword, correlationId = randomUUID()) {
    return users.resetPassword({ token, password, correlationId });
  }

  function postReset(step, body, contentType = "application/json") {
    return fetch(`${apiUrl}/api/v1/admin/users/password-reset/${step}`, {
      method: "POST",
      headers: { "content-type": contentType },
      body: JSON.stringify(body),
    });
  }

  test("returns identical HTTP responses for eligible, disabled and unknown email addresses", async () => {
    const actor = await createUser();
    const disabled = await createUser("DISABLED");
    const unknown = `${randomUUID()}@example.test`;
    for (const email of [actor.email, disabled.email, unknown]) {
      const response = await postReset("request", { email });
      expect(response.status).toBe(202);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("set-cookie")).toBeNull();
      expect(await response.text()).toBe("");
    }
    expect(inbox.take(actor.email, "PASSWORD_RESET")?.url).toContain("/reset-password#token=");
    expect(inbox.take(disabled.email, "PASSWORD_RESET")).toBeUndefined();
    expect(inbox.take(unknown, "PASSWORD_RESET")).toBeUndefined();
    expect((await postReset("request", { email: "invalid-address" })).status).toBe(400);
    for (let attempt = 1; attempt < 5; attempt++) {
      expect((await postReset("request", { email: unknown })).status).toBe(202);
    }
    expect((await postReset("request", { email: ` ${unknown.toUpperCase()} ` })).status).toBe(429);
  });

  test("redeems a reset link over HTTP and invalidates the old password and session", async () => {
    const user = await createUser();
    const oldSession = await auth.login({ email: user.email, password: oldPassword });
    const request = await postReset("request", { email: user.email });
    expect(request.status).toBe(202);
    const message = inbox.take(user.email, "PASSWORD_RESET");
    const token = new URLSearchParams(new URL(message.url).hash.slice(1)).get("token");
    const unknownToken = randomBytes(32).toString("base64url");
    for (let attempt = 0; attempt < 5; attempt++) {
      expect(
        (await postReset("complete", { token: unknownToken, password: newPassword })).status,
      ).toBe(401);
    }
    expect(
      (await postReset("complete", { token: unknownToken, password: newPassword })).status,
    ).toBe(429);
    expect((await postReset("complete", { token, password: "short" })).status).toBe(400);
    expect(
      (await postReset("complete", { token, password: newPassword }, "text/plain")).status,
    ).toBe(415);
    const completed = await postReset("complete", { token, password: newPassword });
    expect(completed.status).toBe(204);
    expect(completed.headers.get("set-cookie")).toBeNull();
    const correlationId = completed.headers.get("x-correlation-id");
    await expect(
      prisma.auditEvent.findFirstOrThrow({ where: { correlationId } }),
    ).resolves.toMatchObject({
      action: "user.password.reset",
      targetId: user.id,
    });
    expect((await postReset("complete", { token, password: newPassword })).status).toBe(401);
    await expect(auth.getSession(oldSession.token)).resolves.toBeNull();
    await expect(auth.login({ email: user.email, password: oldPassword })).resolves.toMatchObject({
      authenticated: false,
    });
    await expect(auth.login({ email: user.email, password: newPassword })).resolves.toMatchObject({
      authenticated: true,
    });
  });

  test("redeems a 30-minute link, changes the password and revokes existing sessions", async () => {
    const user = await createUser();
    const first = await auth.login({ email: user.email, password: oldPassword });
    const second = await auth.login({ email: user.email, password: oldPassword });
    const link = await requestLink(` ${user.email.toUpperCase()} `);
    expect(link.url.pathname).toBe("/th/back-office/reset-password");
    expect(link.url.search).toBe("");
    const record = await prisma.identityToken.findUniqueOrThrow({
      where: { tokenDigest: digest(link.token) },
    });
    expect(record).toMatchObject({
      userId: user.id,
      purpose: "PASSWORD_RESET",
      expiresAt: link.expiresAt,
    });
    expect(record.expiresAt.getTime() - record.createdAt.getTime()).toBe(30 * 60 * 1000);
    await expect(
      prisma.auditEvent.findFirstOrThrow({ where: { correlationId: link.correlationId } }),
    ).resolves.toMatchObject({
      action: "user.password.reset.requested",
      actorId: null,
      targetId: user.id,
    });

    const otherTokenDigest = randomBytes(32);
    const otherLink = await prisma.identityToken.create({
      data: {
        userId: user.id,
        purpose: "PASSWORD_RESET",
        tokenDigest: otherTokenDigest,
        expiresAt: link.expiresAt,
      },
    });
    await expect(redeem(link.token)).resolves.toBe("reset");
    await expect(redeem(link.token)).resolves.toBe("invalid-link");
    await expect(
      prisma.identityToken.findUniqueOrThrow({ where: { id: otherLink.id } }),
    ).resolves.toMatchObject({ revokedAt: expect.any(Date) });
    await expect(auth.getSession(first.token)).resolves.toBeNull();
    await expect(auth.getSession(second.token)).resolves.toBeNull();
    await expect(auth.login({ email: user.email, password: oldPassword })).resolves.toMatchObject({
      authenticated: false,
    });
    await expect(auth.login({ email: user.email, password: newPassword })).resolves.toMatchObject({
      authenticated: true,
    });
    await expect(
      prisma.auditEvent.findFirstOrThrow({
        where: { targetId: user.id, action: "user.password.reset" },
      }),
    ).resolves.toMatchObject({ actorId: user.id, result: "SUCCEEDED", safeChanges: null });
  });

  test("returns the same status for active, invited, disabled and unknown addresses", async () => {
    const active = await createUser();
    const invited = await createUser("INVITED");
    const disabled = await createUser("DISABLED");
    for (const email of [active.email, invited.email, disabled.email, "absent@example.test"]) {
      await expect(
        users.requestPasswordReset({ email, correlationId: randomUUID() }),
      ).resolves.toBe("accepted");
    }
    expect(inbox.take(active.email, "PASSWORD_RESET")).toBeDefined();
    for (const email of [invited.email, disabled.email, "absent@example.test"]) {
      expect(inbox.take(email, "PASSWORD_RESET")).toBeUndefined();
    }
  });

  test("does not consume a valid token when the new password is too short", async () => {
    const user = await createUser();
    const { token } = await requestLink(user.email);
    await expect(redeem(token, "🔑".repeat(14))).resolves.toBe("invalid-password");
    await expect(redeem(token)).resolves.toBe("reset");
  });

  test.each(["expired", "revoked", "wrong purpose", "disabled user"])(
    "rejects a link when it is %s",
    async (condition) => {
      const user = await createUser();
      const { token } = await requestLink(user.email);
      const now = Date.now();
      const changes = {
        expired: { createdAt: new Date(now - 60_000), expiresAt: new Date(now - 1000) },
        revoked: { revokedAt: new Date() },
        "wrong purpose": { purpose: "INVITATION" },
      };
      if (condition === "disabled user") {
        await prisma.internalUser.update({ where: { id: user.id }, data: { status: "DISABLED" } });
      } else {
        await prisma.identityToken.update({
          where: { tokenDigest: digest(token) },
          data: changes[condition],
        });
      }
      await expect(redeem(token)).resolves.toBe("invalid-link");
      await expect(
        prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } }),
      ).resolves.toMatchObject({ passwordHash: oldPasswordHash });
    },
  );

  test("coalesces concurrent requests and accepts concurrent redemption once", async () => {
    const user = await createUser();
    const request = () =>
      users.requestPasswordReset({ email: user.email, correlationId: randomUUID() });
    await expect(Promise.all([request(), request()])).resolves.toEqual(["accepted", "accepted"]);
    await expect(prisma.identityToken.count({ where: { userId: user.id } })).resolves.toBe(1);
    const { url } = inbox.take(user.email, "PASSWORD_RESET");
    const token = new URLSearchParams(new URL(url).hash.slice(1)).get("token");
    const results = await Promise.all([redeem(token), redeem(token)]);
    expect(results.sort()).toEqual(["invalid-link", "reset"]);
  });

  test("rolls back password, link consumption and sessions if the Audit Event write fails", async () => {
    const user = await createUser();
    const session = await auth.login({ email: user.email, password: oldPassword });
    const { token } = await requestLink(user.email);
    await expect(redeem(token, newPassword, "invalid-uuid")).rejects.toThrow();
    await expect(auth.getSession(session.token)).resolves.not.toBeNull();
    await expect(
      prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } }),
    ).resolves.toMatchObject({ passwordHash: oldPasswordHash });
    await expect(
      prisma.identityToken.findUniqueOrThrow({ where: { tokenDigest: digest(token) } }),
    ).resolves.toMatchObject({ consumedAt: null });
  });
});
