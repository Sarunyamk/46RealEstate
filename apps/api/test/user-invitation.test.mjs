import { createHash, randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { ACCOUNT_LINK_DELIVERY } from "../dist/modules/user/interfaces/account-link-delivery.interface.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";

const password = "รหัสผ่านสำหรับทดสอบเท่านั้น";

describe.skipIf(!process.env.TEST_DATABASE_URL)("invitation acceptance through UserModule", () => {
  let app;
  let prisma;
  let users;
  let role;
  let issuer;
  let inbox;
  let apiUrl;

  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    await app.listen(0, "127.0.0.1");
    apiUrl = await app.getUrl();
    prisma = app.get(PrismaService).client;
    users = app.get(UserService);
    inbox = app.get(ACCOUNT_LINK_DELIVERY);
    role = await prisma.role.create({ data: { key: randomUUID() } });
    issuer = await createUser("ACTIVE", "fixture-hash");
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  function createUser(status = "INVITED", passwordHash = null) {
    return prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Invitation fixture",
        roleId: role.id,
        status,
        passwordHash,
      },
    });
  }

  async function createInvitation({ status = "INVITED", ...changes } = {}) {
    const user = await createUser(status);
    const token = randomBytes(32).toString("base64url");
    const tokenRecord = await prisma.identityToken.create({
      data: {
        userId: user.id,
        tokenDigest: createHash("sha256").update(token, "ascii").digest(),
        purpose: "INVITATION",
        createdAt: new Date(Date.now() - 120_000),
        expiresAt: new Date(Date.now() + 60_000),
        ...changes,
      },
    });
    return { user, token, tokenRecord };
  }

  function postInvitation(body, contentType = "application/json") {
    return fetch(`${apiUrl}/api/v1/admin/users/invitations/accept`, {
      method: "POST",
      headers: { "content-type": contentType },
      body: JSON.stringify(body),
    });
  }

  test("accepts an invitation over HTTP without a session and audits the same correlation ID", async () => {
    const { user, token } = await createInvitation();
    const response = await postInvitation({ token, password });
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await response.text()).toBe("");
    const correlationId = response.headers.get("x-correlation-id");
    const audit = await prisma.auditEvent.findFirstOrThrow({ where: { correlationId } });
    expect(audit).toMatchObject({ action: "user.invitation.accepted", actorId: user.id });
    const reused = await postInvitation({ token, password });
    expect(reused.status).toBe(401);
    expect(await reused.json()).toMatchObject({ code: "UNAUTHORIZED" });
  });

  test("rejects invalid requests and rate-limits repeated attempts without consuming a valid link", async () => {
    const { token, tokenRecord } = await createInvitation();
    expect((await postInvitation({ token, password }, "text/plain")).status).toBe(415);
    expect((await postInvitation({ token, password, extra: true })).status).toBe(400);
    expect((await postInvitation({ token, password: "short" })).status).toBe(400);
    const unknownToken = randomBytes(32).toString("base64url");
    for (let attempt = 0; attempt < 5; attempt++) {
      const denied = await postInvitation({ token: unknownToken, password });
      expect(denied.status).toBe(401);
    }
    const limited = await postInvitation({ token: unknownToken, password });
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ code: "RATE_LIMITED" });
    const untouched = await prisma.identityToken.findUniqueOrThrow({
      where: { id: tokenRecord.id },
    });
    expect(untouched.consumedAt).toBeNull();
    expect((await postInvitation({ token, password })).status).toBe(204);
  });

  test("issues a 24-hour link that the invited user can redeem", async () => {
    const user = await createUser();
    const correlationId = randomUUID();
    const result = await users.issueInvitation({
      userId: user.id,
      actorId: issuer.id,
      correlationId,
    });
    expect(result).toBe("issued");

    const message = inbox.take(user.email, "INVITATION");
    const link = new URL(message.url);
    expect(link.origin).toBe("http://localhost:3000");
    expect(link.pathname).toBe("/th/back-office/accept-invitation");
    expect(link.search).toBe("");
    const token = new URLSearchParams(link.hash.slice(1)).get("token");
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const tokenDigest = createHash("sha256").update(token, "ascii").digest();
    const record = await prisma.identityToken.findUniqueOrThrow({ where: { tokenDigest } });
    expect(record.userId).toBe(user.id);
    expect(record.expiresAt).toEqual(message.expiresAt);
    expect(record.expiresAt.getTime() - record.createdAt.getTime()).toBe(24 * 60 * 60 * 1000);

    const audit = await prisma.auditEvent.findFirstOrThrow({ where: { correlationId } });
    expect(audit).toMatchObject({
      actorId: issuer.id,
      action: "user.invitation.issued",
      targetId: user.id,
      safeChanges: null,
    });
    await expect(
      users.acceptInvitation({ token, password, correlationId: randomUUID() }),
    ).resolves.toBe("accepted");
  });

  test("serializes simultaneous issuance and keeps the first usable invitation", async () => {
    const user = await createUser();
    const results = await Promise.all([
      users.issueInvitation({ userId: user.id, actorId: issuer.id, correlationId: randomUUID() }),
      users.issueInvitation({ userId: user.id, actorId: issuer.id, correlationId: randomUUID() }),
    ]);
    expect(results.sort()).toEqual(["already-issued", "issued"]);
    await expect(prisma.identityToken.count({ where: { userId: user.id } })).resolves.toBe(1);
    await expect(prisma.auditEvent.count({ where: { targetId: user.id } })).resolves.toBe(1);
    expect(inbox.take(user.email, "INVITATION")?.url).toBeDefined();
    expect(inbox.take(user.email, "INVITATION")).toBeUndefined();
  });

  test("issues a fresh invitation after the previous link has expired", async () => {
    const { user, token: expiredToken } = await createInvitation({
      expiresAt: new Date(Date.now() - 60_000),
    });
    const correlationId = randomUUID();
    await expect(
      users.issueInvitation({ userId: user.id, actorId: issuer.id, correlationId }),
    ).resolves.toBe("issued");
    expect(inbox.take(user.email, "INVITATION")?.url).not.toContain(expiredToken);
    await expect(
      users.acceptInvitation({ token: expiredToken, password, correlationId: randomUUID() }),
    ).resolves.toBe("invalid-invitation");
  });

  test("leaves the inbox and database untouched when issuance cannot be recorded", async () => {
    const user = await createUser();
    const disabledIssuer = await createUser("DISABLED");
    await expect(
      users.issueInvitation({
        userId: user.id,
        actorId: disabledIssuer.id,
        correlationId: randomUUID(),
      }),
    ).resolves.toBe("invalid-actor");
    await expect(
      users.issueInvitation({ userId: issuer.id, actorId: issuer.id, correlationId: randomUUID() }),
    ).resolves.toBe("not-invited");
    await expect(
      users.issueInvitation({ userId: user.id, actorId: issuer.id, correlationId: "invalid-uuid" }),
    ).rejects.toThrow();
    await expect(prisma.identityToken.count({ where: { userId: user.id } })).resolves.toBe(0);
    expect(inbox.take(user.email, "INVITATION")).toBeUndefined();
  });

  test("does not enable local delivery or create a token in staging", async () => {
    const user = await createUser();
    vi.stubEnv("APP_ENV", "staging");
    let staging;
    try {
      staging = await createApi();
      expect(staging.get(ACCOUNT_LINK_DELIVERY)).toBeNull();
      await expect(
        staging.get(UserService).issueInvitation({
          userId: user.id,
          actorId: issuer.id,
          correlationId: randomUUID(),
        }),
      ).resolves.toBe("delivery-unavailable");
      await expect(prisma.identityToken.count({ where: { userId: user.id } })).resolves.toBe(0);
    } finally {
      await staging?.close();
      vi.stubEnv("APP_ENV", "test");
    }
  });

  test("sets the user's chosen password, consumes the invitation and audits the activation", async () => {
    const { user, token, tokenRecord } = await createInvitation();
    const correlationId = randomUUID();
    await expect(users.acceptInvitation({ token, password, correlationId })).resolves.toBe(
      "accepted",
    );

    const updated = await prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } });
    expect(updated.status).toBe("ACTIVE");
    expect(updated.passwordHash).toMatch(/^\$argon2id\$/);
    expect(updated.passwordHash).not.toBe(password);
    expect(
      (await prisma.identityToken.findUniqueOrThrow({ where: { id: tokenRecord.id } })).consumedAt,
    ).toBeInstanceOf(Date);
    const audit = await prisma.auditEvent.findFirstOrThrow({ where: { correlationId } });
    expect(audit).toMatchObject({
      action: "user.invitation.accepted",
      actorId: user.id,
      actorRoleKey: role.key,
      targetId: user.id,
      result: "SUCCEEDED",
    });
    expect(audit.safeChanges).toEqual({ status: { from: "INVITED", to: "ACTIVE" } });
    const auth = app.get(AuthService);
    await expect(auth.login({ email: user.email, password })).resolves.toMatchObject({
      authenticated: true,
    });
    await expect(
      users.acceptInvitation({ token, password, correlationId: randomUUID() }),
    ).resolves.toBe("invalid-invitation");
  });

  test("counts Unicode characters and keeps the link usable after invalid passwords", async () => {
    const { token, tokenRecord } = await createInvitation();
    const correlationId = randomUUID();
    for (const tooShortOrTooLong of ["🔑".repeat(14), "ก".repeat(342)]) {
      await expect(
        users.acceptInvitation({ token, password: tooShortOrTooLong, correlationId }),
      ).resolves.toBe("invalid-password");
    }
    await expect(
      prisma.identityToken.findUniqueOrThrow({ where: { id: tokenRecord.id } }),
    ).resolves.toMatchObject({ consumedAt: null });
    await expect(
      users.acceptInvitation({ token, password: "🔑".repeat(15), correlationId }),
    ).resolves.toBe("accepted");
  });

  test.each([
    ["expired", { expiresAt: new Date(Date.now() - 60_000) }],
    ["revoked", { revokedAt: new Date() }],
    ["consumed", { consumedAt: new Date() }],
    ["wrong purpose", { purpose: "PASSWORD_RESET" }],
    ["disabled user", { status: "DISABLED" }],
  ])("leaves the account untouched when the link is %s", async (_reason, changes) => {
    const { user, token } = await createInvitation(changes);
    const correlationId = randomUUID();
    await expect(users.acceptInvitation({ token, password, correlationId })).resolves.toBe(
      "invalid-invitation",
    );
    await expect(
      prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } }),
    ).resolves.toMatchObject({ status: user.status, passwordHash: null });
    await expect(prisma.auditEvent.count({ where: { correlationId } })).resolves.toBe(0);
  });

  test("allows only one successful acceptance when two requests use the same token", async () => {
    const { user, token } = await createInvitation();
    const results = await Promise.all([
      users.acceptInvitation({ token, password, correlationId: randomUUID() }),
      users.acceptInvitation({ token, password, correlationId: randomUUID() }),
    ]);
    expect(results.sort()).toEqual(["accepted", "invalid-invitation"]);
    await expect(prisma.auditEvent.count({ where: { targetId: user.id } })).resolves.toBe(1);
  });

  test("rolls back activation and token consumption if the Audit Event write fails", async () => {
    const { user, token, tokenRecord } = await createInvitation();
    await expect(
      users.acceptInvitation({ token, password, correlationId: "invalid-uuid" }),
    ).rejects.toThrow();
    await expect(
      prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } }),
    ).resolves.toMatchObject({ status: "INVITED", passwordHash: null });
    await expect(
      prisma.identityToken.findUniqueOrThrow({ where: { id: tokenRecord.id } }),
    ).resolves.toMatchObject({ consumedAt: null });
  });
});
