import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";

const api = "http://127.0.0.1:4400";
const web = "http://127.0.0.1:3300";
const children = [];
const databaseUrl = process.env.TEST_DATABASE_URL;
if (databaseUrl) {
  const target = new URL(databaseUrl);
  assert.equal(
    target.hostname,
    "127.0.0.1",
    "Run Back Office smoke against the local test database",
  );
  assert.equal(target.pathname, "/realestate_test", "Back Office smoke requires a test database");
}

function start(relativeDirectory, args, env) {
  const child = spawn(process.execPath, args, {
    cwd: fileURLToPath(new URL(relativeDirectory, import.meta.url)),
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  children.push(child);
}
async function available(url) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const result = await fetch(url, { signal: AbortSignal.timeout(2000) }).catch(() => undefined);
    if (result?.ok) return result;
    if (children.some(({ exitCode }) => exitCode !== null)) break;
    await setTimeout(250);
  }
  throw new Error("Smoke endpoint unavailable: " + url);
}

async function testBackOffice() {
  const requireApi = createRequire(new URL("../apps/api/package.json", import.meta.url));
  const { PrismaPg } = requireApi("@prisma/adapter-pg");
  const { PrismaClient } = await import("../apps/api/dist/generated/prisma/client.js");
  const { Argon2idPasswordHasher } =
    await import("../apps/api/dist/platform/password-hasher/adapters/argon2id-password-hasher.js");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  const password = randomBytes(24).toString("base64url");
  const email = `${randomUUID()}@example.test`;
  try {
    await prisma.internalUser.create({
      data: {
        email,
        displayName: "Smoke fixture",
        status: "ACTIVE",
        passwordHash: await new Argon2idPasswordHasher().hash(password),
        role: { create: { key: randomUUID() } },
      },
    });
  } finally {
    await prisma.$disconnect();
  }

  const signIn = web + "/th/back-office/sign-in";
  const portal = web + "/th/back-office";
  const loginUrl = web + "/api/auth/login";
  const logoutUrl = web + "/api/auth/logout";
  const unauthorized = await fetch(portal, { redirect: "manual" });
  assert.equal(unauthorized.headers.get("location"), "/th/back-office/sign-in");
  const signInHtml = await (await available(signIn)).text();
  assert.match(signInHtml, /type="password"/);
  assert.match(signInHtml, /data-slot="input"/);
  assert.match(signInHtml, /data-slot="field-label"[^>]*for="sign-in-email"/);
  assert.match(signInHtml, /data-slot="field-label"[^>]*for="sign-in-password"/);
  assert.match(signInHtml, /id="sign-in-email"[^>]*autoComplete="username"/i);
  assert.match(signInHtml, /id="sign-in-password"[^>]*autoComplete="current-password"/i);
  assert.match(signInHtml, /เข้าสู่ระบบ/);
  assert.match(signInHtml, /noindex, nofollow/);
  assert.match(await (await available(web + "/en/back-office/sign-in")).text(), /Sign in/);
  const requestLogin = (origin, input, cookie) =>
    fetch(loginUrl, {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(cookie && { cookie }) },
      body: JSON.stringify(input),
    });
  assert.equal(
    (await requestLogin("https://cross-origin.invalid", { email, password })).status,
    403,
  );
  assert.equal(
    (
      await fetch(loginUrl, {
        method: "POST",
        headers: { origin: web },
        body: new URLSearchParams({ email, password }),
      })
    ).status,
    415,
  );
  assert.equal((await requestLogin(web, { email, password: "a".repeat(8192) })).status, 413);
  assert.equal((await requestLogin(web, { email, password, extra: true })).status, 400);
  assert.equal((await requestLogin(web, { email, password: "wrong password" })).status, 401);
  const response = await requestLogin(web, { email, password });
  assert.equal(response.status, 204);
  assert.equal(await response.text(), "");
  assert.match(response.headers.get("cache-control"), /no-store/);
  const setCookie = response.headers.get("set-cookie");
  assert.match(setCookie, /^__Host-46-session=[A-Za-z0-9_-]{43};/);
  assert.match(setCookie, /; HttpOnly/i);
  assert.match(setCookie, /; Secure/i);
  assert.match(setCookie, /; SameSite=lax/i);
  assert.match(setCookie, /; Path=\//i);
  assert.doesNotMatch(setCookie, /; Domain=/i);
  const cookie = setCookie.split(";", 1)[0];
  const page = await fetch(portal, { headers: { cookie } });
  assert.match(page.headers.get("cache-control"), /no-store/);
  const html = await page.text();
  assert.match(html, /คุณเข้าสู่ระบบแล้ว/);
  assert.ok(!html.includes(cookie.slice(cookie.indexOf("=") + 1)));
  assert.ok(!html.includes(password));
  assert.ok(!html.includes(email));
  const rotated = await requestLogin(web, { email, password }, cookie);
  assert.equal(rotated.status, 204);
  const newCookie = rotated.headers.get("set-cookie").split(";", 1)[0];
  assert.notEqual(newCookie, cookie);
  const oldSession = await fetch(portal, { headers: { cookie }, redirect: "manual" });
  assert.equal(oldSession.headers.get("location"), "/th/back-office/sign-in");
  assert.equal(
    (await fetch(logoutUrl, { method: "POST", headers: { cookie: newCookie } })).status,
    403,
  );
  const logout = await fetch(logoutUrl, {
    method: "POST",
    headers: { origin: web, cookie: newCookie },
  });
  assert.equal(logout.status, 204);
  assert.match(logout.headers.get("set-cookie"), /Max-Age=0/i);
  const revoked = await fetch(portal, { headers: { cookie: newCookie }, redirect: "manual" });
  assert.equal(revoked.headers.get("location"), "/th/back-office/sign-in");
  console.log("Back Office sign-in and logout smoke passed");
}

try {
  start("../apps/api/", ["dist/main.js"], {
    API_HOST: "127.0.0.1",
    API_PORT: "4400",
    APP_ENV: "test",
    ...(databaseUrl && { DATABASE_URL: databaseUrl }),
  });
  await available(api + "/health/live");
  start(
    "../apps/web/",
    ["node_modules/next/dist/bin/next", "start", "-p", "3300", "-H", "127.0.0.1"],
    { NEST_API_URL: api },
  );
  const thai = await (await available(web + "/th")).text();
  assert.match(thai, /<html lang="th">.*เชื่อมต่อสำเร็จ/s);
  assert.match(thai, /aria-label="เลือกภาษา".*hrefLang="en".*>English<\/a>/is);
  const english = await (await available(web + "/en")).text();
  assert.match(english, /<html lang="en">.*Connection available/s);
  assert.match(english, /aria-label="Choose a language".*hrefLang="th".*>ภาษาไทย<\/a>/is);
  assert.match(english, /noindex, nofollow/);
  const redirect = await fetch(web, { redirect: "manual" });
  assert.equal(redirect.status, 307);
  assert.equal(redirect.headers.get("location"), "/th");
  assert.equal((await fetch(web + "/fr")).status, 404);
  assert.deepEqual(await (await available(web + "/api/health/live")).json(), { status: "ok" });
  assert.equal((await fetch(api + "/docs")).status, 404);
  console.log("Foundation smoke passed");
  if (databaseUrl) await testBackOffice();
} finally {
  for (const child of children.reverse()) if (child.exitCode === null) child.kill();
}
