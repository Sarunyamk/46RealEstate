import { createHash, randomBytes, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { UserService } from "../dist/modules/user/user.service.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";

const password = "รหัสผ่านสำหรับทดสอบเท่านั้น";

describe.skipIf(!process.env.TEST_DATABASE_URL)("invitation acceptance through UserModule", () => {
  let app;
  let prisma;
  let users;
  let role;

  beforeAll(async () => {
    vi.stubEnv("APP_ENV", "test");
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    app = await createApi();
    prisma = app.get(PrismaService).client;
    users = app.get(UserService);
    role = await prisma.role.create({ data: { key: randomUUID() } });
  });

  afterAll(async () => {
    await app?.close();
    vi.unstubAllEnvs();
  });

  async function createInvitation({ status = "INVITED", ...changes } = {}) {
    const user = await prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Invitation fixture",
        roleId: role.id,
        status,
      },
    });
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
