import { argon2, createHash, randomBytes, randomUUID } from "node:crypto";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { createApi } from "../dist/bootstrap/create-api.js";
import { OpaqueSessionTokens } from "../dist/modules/auth/adapters/opaque-session-tokens.js";
import { AuthService } from "../dist/modules/auth/auth.service.js";
import { AUTH_REPOSITORY } from "../dist/modules/auth/interfaces/auth-repository.interface.js";
import { PrismaService } from "../dist/platform/database/prisma.service.js";
import { Argon2idPasswordHasher } from "../dist/platform/password-hasher/adapters/argon2id-password-hasher.js";

const password = "รหัสผ่านสำหรับทดสอบ";
const hasher = new Argon2idPasswordHasher();

async function makeLegacyHash() {
  const salt = randomBytes(16);
  const tag = await promisify(argon2)("argon2id", {
    message: Buffer.from(password),
    nonce: salt,
    memory: 19456,
    passes: 2,
    parallelism: 1,
    tagLength: 32,
  });
  const [saltValue, tagValue] = [salt, tag].map((value) =>
    value.toString("base64").replace(/=+$/, ""),
  );
  return `$argon2id$v=19$m=19456,t=2,p=1$${saltValue}$${tagValue}`;
}

test("Argon2id uses random salts and verifies current and legacy hashes", async () => {
  const hash = await hasher.hash(password);
  expect(await hasher.hash(password)).not.toEqual(hash);
  await expect(hasher.verify(password, hash)).resolves.toEqual({
    verified: true,
    needsRehash: false,
  });
  await expect(hasher.verify(password, await makeLegacyHash())).resolves.toEqual({
    verified: true,
    needsRehash: true,
  });
});

test("rejects wrong passwords, missing hashes, and malformed or unsupported Argon2id settings", async () => {
  const hash = await hasher.hash(password);
  await expect(hasher.verify("incorrect", hash)).resolves.toEqual({ verified: false });
  for (const unsupported of [
    null,
    hash + "\n",
    hash.replace("32768", "99999"),
    hash.replace("v=19", "v=16"),
  ]) {
    await expect(hasher.verify(password, unsupported)).resolves.toEqual({ verified: false });
  }
});

describe.skipIf(!process.env.TEST_DATABASE_URL)(
  "login against PostgreSQL through the Nest module",
  () => {
    let app;
    let prisma;
    let auth;
    let roleId;
    let authUrl;

    beforeAll(async () => {
      vi.stubEnv("APP_ENV", "test");
      vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
      app = await createApi();
      await app.listen(0, "127.0.0.1");
      authUrl = (await app.getUrl()) + "/api/v1/admin/auth";
      prisma = app.get(PrismaService).client;
      auth = app.get(AuthService);
      roleId = (await prisma.role.create({ data: { key: randomUUID() } })).id;
    });

    afterAll(async () => {
      await app?.close();
      vi.unstubAllEnvs();
    });

    function createUser(status, passwordHash) {
      return prisma.internalUser.create({
        data: {
          email: `${randomUUID()}@example.test`,
          displayName: "Login fixture",
          roleId,
          status,
          passwordHash,
        },
      });
    }

    function sessionFor(token) {
      const tokenDigest = createHash("sha256").update(token, "ascii").digest();
      return prisma.session.findUniqueOrThrow({ where: { tokenDigest } });
    }

    function requestLogin(body) {
      return fetch(authUrl + "/login", {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify(body),
      });
    }

    test("keeps login public and validates its JSON body before creating a session", async () => {
      const user = await createUser("ACTIVE", await hasher.hash(password));
      const unsupported = await fetch(authUrl + "/login", {
        method: "POST",
        body: new URLSearchParams({ email: user.email, password }),
      });
      expect(unsupported.status).toBe(415);
      expect((await requestLogin({ email: user.email, password, extra: true })).status).toBe(400);

      const result = await requestLogin({ email: user.email, password });
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toBe("no-store");
      const login = await result.json();
      expect(Object.keys(login).sort()).toEqual(["expiresAt", "token"]);
      expect((await fetch(authUrl + "/session")).status).toBe(401);
      expect((await fetch(authUrl + "/logout", { method: "POST" })).status).toBe(401);

      const headers = { authorization: `Bearer ${login.token}` };
      const session = await fetch(authUrl + "/session", { headers });
      expect(session.status).toBe(200);
      expect(await session.json()).toEqual({ expiresAt: login.expiresAt });
      expect((await fetch(authUrl + "/logout", { method: "POST", headers })).status).toBe(204);
      expect((await fetch(authUrl + "/session", { headers })).status).toBe(401);
    });

    test("session guard rejects expired sessions and inactive users", async () => {
      const hash = await hasher.hash(password);
      const expired = await createUser("ACTIVE", hash);
      const inactive = await createUser("ACTIVE", hash);
      const expiredLogin = await auth.login({ email: expired.email, password });
      const inactiveLogin = await auth.login({ email: inactive.email, password });
      const session = await sessionFor(expiredLogin.token);
      await prisma.session.update({
        where: { id: session.id },
        data: { createdAt: new Date("2020-01-01"), expiresAt: new Date("2020-01-02") },
      });
      await prisma.internalUser.update({
        where: { id: inactive.id },
        data: { status: "DISABLED" },
      });
      for (const { token } of [expiredLogin, inactiveLogin]) {
        const response = await fetch(authUrl + "/session", {
          headers: { authorization: `Bearer ${token}` },
        });
        expect(response.status).toBe(401);
      }
    });

    test("throttles the same email independently of case before doing more password work", async () => {
      const email = `${randomUUID()}@example.test`;
      for (let attempt = 0; attempt < 5; attempt++) {
        const response = await requestLogin({ email, password });
        expect(response.status).toBe(401);
      }
      const limited = await requestLogin({ email: email.toUpperCase(), password });
      expect(limited.status).toBe(429);
      expect(await limited.json()).toMatchObject({ code: "RATE_LIMITED" });
    });

    test("stores a digest and expiry, leaves MFA pending, and rehashes at successful login", async () => {
      const oldHash = await makeLegacyHash();
      const user = await createUser("ACTIVE", oldHash);
      const result = await auth.login({ email: ` ${user.email.toUpperCase()} `, password });
      expect(result.authenticated).toBe(true);
      expect(Buffer.from(result.token, "base64url")).toHaveLength(32);
      const session = await sessionFor(result.token);
      expect(session).toMatchObject({
        userId: user.id,
        expiresAt: result.expiresAt,
        revokedAt: null,
        mfaVerifiedAt: null,
      });
      expect(session.expiresAt.getTime() - session.createdAt.getTime()).toBe(8 * 60 * 60 * 1000);
      const updated = await prisma.internalUser.findUniqueOrThrow({ where: { id: user.id } });
      await expect(hasher.verify(password, updated.passwordHash)).resolves.toEqual({
        verified: true,
        needsRehash: false,
      });
    });

    test("returns the same denial for wrong, unknown, invited and disabled credentials", async () => {
      const hash = await hasher.hash(password);
      const active = await createUser("ACTIVE", hash);
      const disabled = await createUser("DISABLED", hash);
      const invited = await createUser("INVITED", null);
      for (const [email, attempt] of [
        [active.email, "incorrect"],
        [active.email, "ก".repeat(342)],
        [disabled.email, password],
        [invited.email, password],
        ["absent@example.test", password],
      ]) {
        await expect(auth.login({ email, password: attempt })).resolves.toEqual({
          authenticated: false,
        });
      }
      await expect(
        prisma.session.count({ where: { userId: { in: [active.id, disabled.id, invited.id] } } }),
      ).resolves.toBe(0);
    });

    test("rotates the same account's previous session and leaves another account's session intact", async () => {
      const hash = await hasher.hash(password);
      const owner = await createUser("ACTIVE", hash);
      const other = await createUser("ACTIVE", hash);
      const first = await auth.login({ email: owner.email, password });
      const otherLogin = await auth.login({
        email: other.email,
        password,
        previousToken: first.token,
      });
      expect(otherLogin.authenticated).toBe(true);
      await expect(sessionFor(first.token)).resolves.toMatchObject({ revokedAt: null });

      const next = await auth.login({
        email: owner.email,
        password,
        previousToken: first.token,
      });
      expect(next.authenticated).toBe(true);
      expect(next.token).not.toBe(first.token);
      const saved = await sessionFor(next.token);
      await expect(sessionFor(first.token)).resolves.toMatchObject({ revokedAt: saved.createdAt });
      await expect(sessionFor(otherLogin.token)).resolves.toMatchObject({ revokedAt: null });
    });

    test.each(["account disabled", "password changed"])(
      "denies a session when %s after verification",
      async (change) => {
        const hash = await hasher.hash(password);
        const user = await createUser("ACTIVE", hash);
        const data =
          change === "account disabled"
            ? { status: "DISABLED" }
            : { passwordHash: await hasher.hash("new test password") };
        const passwords = {
          hash: hasher.hash.bind(hasher),
          async verify(input, storedHash) {
            const result = await hasher.verify(input, storedHash);
            await prisma.internalUser.update({ data, where: { id: user.id } });
            return result;
          },
        };
        const service = new AuthService(
          app.get(AUTH_REPOSITORY),
          passwords,
          new OpaqueSessionTokens(),
        );
        await expect(service.login({ email: user.email, password })).resolves.toEqual({
          authenticated: false,
        });
        await expect(prisma.session.count({ where: { userId: user.id } })).resolves.toBe(0);
      },
    );
  },
);
