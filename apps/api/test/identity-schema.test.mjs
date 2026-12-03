import { randomBytes, randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, expect, test } from "vitest";
import { PrismaClient } from "../dist/generated/prisma/client.js";

const databaseUrl = process.env.TEST_DATABASE_URL;
const prisma = databaseUrl
  ? new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) })
  : undefined;

afterAll(async () => {
  await prisma?.$disconnect();
});

test.skipIf(!databaseUrl)(
  "stores timestamps for all identity tables and refreshes updatedAt on write",
  async () => {
    const columns = await prisma.$queryRaw`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name IN ('created_at', 'updated_at')
      AND table_name IN ('internal_users', 'roles', 'capabilities', 'role_capabilities',
        'user_grants', 'sessions', 'identity_tokens', 'audit_events')
      AND data_type = 'timestamp with time zone' AND is_nullable = 'NO'
  `;
    expect(columns.filter(({ column_name }) => column_name === "created_at")).toHaveLength(8);
    expect(
      columns
        .filter(({ column_name }) => column_name === "updated_at")
        .map(({ table_name }) => table_name)
        .sort(),
    ).toEqual([
      "capabilities",
      "identity_tokens",
      "internal_users",
      "roles",
      "sessions",
      "user_grants",
    ]);

    const initial = new Date("2020-01-01T00:00:00Z");
    const role = await prisma.role.create({
      data: { key: randomUUID(), createdAt: initial, updatedAt: initial },
    });
    const updated = await prisma.role.update({
      where: { id: role.id },
      data: { key: randomUUID() },
    });
    expect(updated.createdAt).toEqual(initial);
    expect(updated.updatedAt.getTime()).toBeGreaterThan(initial.getTime());
  },
);

test.skipIf(!databaseUrl)(
  "persists a role bundle, per-user denial and attributed audit event",
  async () => {
    const capabilityKey = `fixture.${randomUUID()}`;
    await prisma.capability.create({ data: { key: capabilityKey } });
    const role = await prisma.role.create({
      data: { key: randomUUID(), roleCapabilities: { create: { capabilityKey } } },
    });
    const user = await prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Invited fixture",
        roleId: role.id,
        grants: { create: { capabilityKey, effect: "DENY" } },
      },
      include: { grants: true, role: { include: { roleCapabilities: true } } },
    });
    expect(user.status).toBe("INVITED");
    expect(user.passwordHash).toBeNull();
    expect(user.role.roleCapabilities).toMatchObject([{ capabilityKey }]);
    expect(user.grants).toMatchObject([{ capabilityKey, effect: "DENY" }]);
    await expect(
      prisma.userGrant.create({
        data: { userId: user.id, capabilityKey, effect: "ALLOW" },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
    await expect(
      prisma.internalUser.create({
        data: { email: user.email.toUpperCase(), displayName: "Other fixture", roleId: role.id },
      }),
    ).rejects.toThrow(/chk_internal_users_email_canonical/);
    await expect(
      prisma.internalUser.update({
        where: { id: user.id },
        data: { status: "ACTIVE" },
      }),
    ).rejects.toThrow(/chk_internal_users_password_status/);

    const event = await prisma.auditEvent.create({
      data: {
        actorId: user.id,
        actorRoleKey: role.key,
        capabilityKey,
        action: "fixture.read",
        targetType: "InternalUser",
        targetId: user.id,
        result: "DENIED",
        correlationId: randomUUID(),
        occurredAt: new Date("2020-01-01T00:00:00Z"),
        safeChanges: { disposition: "denied" },
      },
    });
    expect(event.createdAt.getTime()).toBeGreaterThan(event.occurredAt.getTime());
    await prisma.userGrant.delete({
      where: { userId_capabilityKey: { userId: user.id, capabilityKey } },
    });
    await expect(prisma.internalUser.delete({ where: { id: user.id } })).rejects.toMatchObject({
      code: "P2003",
    });
    await expect(prisma.auditEvent.findUnique({ where: { id: event.id } })).resolves.toMatchObject({
      actorId: user.id,
      result: "DENIED",
    });
  },
);

test.skipIf(!databaseUrl)("enforces token digest uniqueness, length and expiry order", async () => {
  const role = await prisma.role.create({ data: { key: randomUUID() } });
  const user = await prisma.internalUser.create({
    data: { email: `${randomUUID()}@example.test`, displayName: "Test fixture", roleId: role.id },
  });
  const data = {
    userId: user.id,
    tokenDigest: randomBytes(32),
    createdAt: new Date("2026-12-03T03:00:00Z"),
    expiresAt: new Date("2026-12-03T04:00:00Z"),
  };
  await prisma.session.create({ data });
  await expect(prisma.session.create({ data })).rejects.toMatchObject({ code: "P2002" });
  await expect(
    prisma.session.create({
      data: { ...data, tokenDigest: randomBytes(16) },
    }),
  ).rejects.toThrow(/chk_sessions_digest_length/);

  const invitation = { ...data, purpose: "INVITATION" };
  await expect(
    prisma.identityToken.create({
      data: { ...invitation, expiresAt: data.createdAt },
    }),
  ).rejects.toThrow(/chk_identity_tokens_expiry/);
  await prisma.identityToken.create({ data: invitation });
  await expect(
    prisma.identityToken.create({
      data: { ...data, purpose: "PASSWORD_RESET" },
    }),
  ).rejects.toMatchObject({ code: "P2002" });
});
