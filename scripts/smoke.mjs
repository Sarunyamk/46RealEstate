import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";
import { smokePropertyAttributes } from "./smoke-property-attributes.mjs";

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
  const { AUDIT_EVENTS_READ_CAPABILITY } =
    await import("../apps/api/dist/modules/audit/audit.constants.js");
  const { PROPERTY_SCHEMA_MANAGE_CAPABILITY } =
    await import("../apps/api/dist/modules/property-schema/property-schema.constants.js");
  const { PROPERTY_CATALOG_MANAGE_CAPABILITY } =
    await import("../apps/api/dist/modules/property-catalog/property-catalog.constants.js");
  const {
    ACCOUNT_CREATE_CAPABILITY,
    USER_GRANT_MANAGE_CAPABILITY,
    ACCOUNT_ROLE_CAPABILITY,
    USER_LIST_CAPABILITY: capabilityKey,
    ACCOUNT_STATUS_CAPABILITY,
    INVITATION_CANCEL_CAPABILITY,
    INVITATION_ISSUE_CAPABILITY,
    STAFF_ACCOUNT_ROLES,
  } = await import("../apps/api/dist/modules/user/user.constants.js");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
  const password = randomBytes(24).toString("base64url");
  const email = `${randomUUID()}@example.test`;
  const resetEmail = `${randomUUID()}@example.test`;
  const adminEmail = `${randomUUID()}@example.test`;
  const catalogManagerEmail = `${randomUUID()}@example.test`;
  const invitedEmail = `${randomUUID()}@example.test`;
  const invitationToken = randomBytes(32).toString("base64url");
  const resetToken = randomBytes(32).toString("base64url");
  const statusTargetEmail = `${randomUUID()}@example.test`;
  let statusTargetId;
  let activeAccountCount;
  let invitationTargetId;
  try {
    const passwordHash = await new Argon2idPasswordHasher().hash(password);
    const smokeUser = await prisma.internalUser.create({
      data: {
        email,
        displayName: "Smoke fixture",
        status: "ACTIVE",
        passwordHash,
        role: { create: { key: randomUUID() } },
      },
    });
    const resetUser = await prisma.internalUser.create({
      data: {
        email: resetEmail,
        displayName: "Password reset smoke fixture",
        status: "ACTIVE",
        passwordHash,
        roleId: smokeUser.roleId,
      },
    });
    await prisma.identityToken.create({
      data: {
        userId: resetUser.id,
        purpose: "PASSWORD_RESET",
        tokenDigest: createHash("sha256").update(resetToken, "ascii").digest(),
        expiresAt: new Date(Date.now() + 600_000),
      },
    });
    const adminCapabilities = [
      capabilityKey,
      ACCOUNT_CREATE_CAPABILITY,
      ACCOUNT_ROLE_CAPABILITY,
      ACCOUNT_STATUS_CAPABILITY,
      INVITATION_CANCEL_CAPABILITY,
      INVITATION_ISSUE_CAPABILITY,
      AUDIT_EVENTS_READ_CAPABILITY,
      PROPERTY_SCHEMA_MANAGE_CAPABILITY,
      PROPERTY_CATALOG_MANAGE_CAPABILITY,
      USER_GRANT_MANAGE_CAPABILITY,
    ];
    await prisma.capability.createMany({
      data: adminCapabilities.map((key) => ({ key })),
      skipDuplicates: true,
    });
    const adminRole = await prisma.role.upsert({
      where: { key: "admin" },
      update: {},
      create: { key: "admin" },
    });
    const agentRole = await prisma.role.upsert({
      where: { key: "agent" },
      update: {},
      create: { key: "agent" },
    });
    await prisma.internalUser.create({
      data: {
        email: adminEmail,
        displayName: "Account list administrator",
        passwordHash,
        roleId: adminRole.id,
        status: "ACTIVE",
        grants: {
          create: adminCapabilities.map((key) => ({
            capabilityKey: key,
            effect: "ALLOW",
          })),
        },
      },
    });
    const invitedUser = await prisma.internalUser.create({
      data: { email: invitedEmail, displayName: "Invited account fixture", roleId: agentRole.id },
    });
    const invitationTarget = await prisma.internalUser.create({
      data: {
        email: `${randomUUID()}@example.test`,
        displayName: "Invitation issuance fixture",
        roleId: agentRole.id,
      },
    });
    invitationTargetId = invitationTarget.id;
    await prisma.identityToken.create({
      data: {
        userId: invitedUser.id,
        purpose: "INVITATION",
        tokenDigest: createHash("sha256").update(invitationToken, "ascii").digest(),
        expiresAt: new Date(Date.now() + 600_000),
      },
    });
    const statusTarget = await prisma.internalUser.create({
      data: {
        email: statusTargetEmail,
        displayName: "Status change fixture",
        passwordHash,
        roleId: agentRole.id,
        status: "ACTIVE",
        createdAt: new Date("2100-01-01T00:00:00.000Z"),
      },
    });
    statusTargetId = statusTarget.id;
    await prisma.internalUser.createMany({
      data: Array.from({ length: 26 }, () => ({
        email: `${randomUUID()}@example.test`,
        displayName: "Active account fixture",
        passwordHash,
        roleId: agentRole.id,
        status: "ACTIVE",
      })),
    });
    const catalogRole = await prisma.role.upsert({
      where: { key: "manager" },
      update: {},
      create: { key: "manager" },
    });
    await prisma.internalUser.create({
      data: {
        email: catalogManagerEmail,
        displayName: "Catalog Manager smoke fixture",
        roleId: catalogRole.id,
        status: "ACTIVE",
        passwordHash,
        grants: {
          create: [
            { capabilityKey: PROPERTY_CATALOG_MANAGE_CAPABILITY, effect: "ALLOW" },
            { capabilityKey: PROPERTY_SCHEMA_MANAGE_CAPABILITY, effect: "DENY" },
          ],
        },
      },
    });
    activeAccountCount = await prisma.internalUser.count({
      where: { status: "ACTIVE", role: { key: { in: STAFF_ACCOUNT_ROLES } } },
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
  assert.match(signInHtml, /<html lang="th">/);
  assert.doesNotMatch(signInHtml, /aria-label="เลือกภาษา"|aria-label="Choose a language"/);
  const legacySignIn = await fetch(web + "/en/back-office/sign-in", { redirect: "manual" });
  assert.equal(legacySignIn.status, 308);
  assert.equal(legacySignIn.headers.get("location"), "/th/back-office/sign-in");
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
  const accountList = web + "/th/back-office/users";
  assert.equal(
    (await fetch(accountList, { redirect: "manual" })).headers.get("location"),
    "/th/back-office/sign-in",
  );
  const forbidden = await (await fetch(accountList, { headers: { cookie } })).text();
  assert.match(forbidden, /คุณไม่มีสิทธิ์ดูรายชื่อบัญชี/);
  assert.ok(!forbidden.includes(invitedEmail));

  const administrator = await requestLogin(web, { email: adminEmail, password });
  assert.equal(administrator.status, 204);
  const adminCookie = administrator.headers.get("set-cookie").split(";", 1)[0];
  const readAccounts = (path) => fetch(web + path, { headers: { cookie: adminCookie } });
  const invited = await readAccounts("/th/back-office/users?status=INVITED");
  assert.equal(invited.status, 200);
  assert.match(invited.headers.get("cache-control"), /no-store/);
  const invitedHtml = await invited.text();
  assert.match(invitedHtml, /data-slot="table"/);
  assert.match(invitedHtml, /รอรับคำเชิญ/);
  assert.match(invitedHtml, /ตัวแทน/);
  assert.match(invitedHtml, /aria-label="ออกคำเชิญ Invitation issuance fixture"/);
  assert.doesNotMatch(invitedHtml, /aria-label="ออกคำเชิญ Invited account fixture"/);
  assert.doesNotMatch(invitedHtml, /aria-label="เลือกภาษา"|aria-label="Choose a language"/);
  assert.match(invitedHtml, /noindex, nofollow/);
  assert.ok(invitedHtml.includes(invitedEmail));
  assert.ok(!invitedHtml.includes(adminEmail));
  assert.ok(!invitedHtml.includes(adminCookie.slice(adminCookie.indexOf("=") + 1)));

  const issueUrl = web + `/api/users/${invitationTargetId}/invitations`;
  const issueInvite = (origin, session) =>
    fetch(issueUrl, {
      method: "POST",
      headers: { origin, ...(session && { cookie: session }) },
    });
  assert.equal((await issueInvite("https://cross-origin.invalid", adminCookie)).status, 403);
  assert.equal((await issueInvite(web)).status, 401);
  assert.equal((await issueInvite(web, cookie)).status, 403);
  const issued = await issueInvite(web, adminCookie);
  assert.equal(issued.status, 204);
  assert.equal(issued.headers.get("cache-control"), "no-store");
  assert.equal(await issued.text(), "");
  const afterIssuing = await (await readAccounts("/th/back-office/users?status=INVITED")).text();
  assert.match(afterIssuing, /Invitation issuance fixture/);
  assert.doesNotMatch(afterIssuing, /aria-label="ออกคำเชิญ Invitation issuance fixture"/);
  assert.match(afterIssuing, /aria-label="ยกเลิกคำเชิญ Invitation issuance fixture"/);
  assert.equal((await issueInvite(web, adminCookie)).status, 409);
  console.log("Back Office invitation issuance smoke passed");

  const nestInvitations = await fetch(api + "/api/v1/admin/users?status=INVITED&pageSize=100", {
    headers: { authorization: `Bearer ${adminCookie.slice(adminCookie.indexOf("=") + 1)}` },
  });
  assert.equal(nestInvitations.status, 200);
  const { items: invitedAccounts } = await nestInvitations.json();
  const { cancellableInvitationId } = invitedAccounts.find(({ id }) => id === invitationTargetId);
  assert.match(cancellableInvitationId, /^[a-f0-9-]{36}$/i);
  const cancelInvite = (origin, session) =>
    fetch(`${issueUrl}/${cancellableInvitationId}`, {
      method: "DELETE",
      headers: { origin, ...(session && { cookie: session }) },
    });
  assert.equal((await cancelInvite("https://cross-origin.invalid", adminCookie)).status, 403);
  assert.equal((await cancelInvite(web)).status, 401);
  assert.equal((await cancelInvite(web, cookie)).status, 403);
  const cancelled = await cancelInvite(web, adminCookie);
  assert.equal(cancelled.status, 204);
  assert.equal(cancelled.headers.get("cache-control"), "no-store");
  assert.equal(await cancelled.text(), "");
  const afterCancellation = await (
    await readAccounts("/th/back-office/users?status=INVITED")
  ).text();
  assert.match(afterCancellation, /aria-label="ออกคำเชิญ Invitation issuance fixture"/);
  assert.doesNotMatch(afterCancellation, /aria-label="ยกเลิกคำเชิญ Invitation issuance fixture"/);
  assert.equal((await issueInvite(web, adminCookie)).status, 204);
  console.log("Back Office invitation cancellation smoke passed");

  const legacyList = await fetch(web + "/en/back-office/users?status=ACTIVE&page=2", {
    redirect: "manual",
    headers: { cookie: adminCookie },
  });
  assert.equal(legacyList.status, 308);
  assert.equal(legacyList.headers.get("location"), "/th/back-office/users?status=ACTIVE&page=2");
  const firstActivePage = await (await readAccounts("/th/back-office/users?status=ACTIVE")).text();
  const activeTotalPages = Math.ceil(activeAccountCount / 25);
  assert.match(firstActivePage, /กรองตามสถานะ/);
  assert.match(firstActivePage, /รายการต่อหน้า/);
  assert.match(
    firstActivePage,
    new RegExp(`data-slot="pagination-summary"[^>]*>หน้า 1 จาก ${activeTotalPages}</p>`),
  );
  assert.match(
    firstActivePage,
    /<a\b(?=[^>]*aria-current="page")(?=[^>]*aria-label="หน้า 1")[^>]*>1<\/a>/,
  );
  assert.match(firstActivePage, /<th\b[^>]*>ลำดับ<\/th>/);
  assert.match(firstActivePage, /<summary\b[^>]*>ตัวอย่างตัวกรองรายคอลัมน์/);
  assert.match(firstActivePage, /<tbody\b[^>]*><tr\b[^>]*><td\b[^>]*>1<\/td>/);
  assert.match(firstActivePage, /<option\b(?=[^>]*value="25")(?=[^>]*selected)[^>]*>25/);
  assert.match(firstActivePage, /aria-label="ปิดใช้งาน Status change fixture"/);
  assert.match(firstActivePage, /<button\b(?=[^>]*aria-label="ก่อนหน้า")(?=[^>]*disabled)[^>]*>/);
  assert.match(firstActivePage, /href="\/th\/back-office\/users\?status=ACTIVE&amp;page=2"/);
  assert.ok(!firstActivePage.includes(invitedEmail));
  const secondActivePage = await (
    await readAccounts("/th/back-office/users?status=ACTIVE&page=2")
  ).text();
  assert.match(secondActivePage, /<tbody\b[^>]*><tr\b[^>]*><td\b[^>]*>26<\/td>/);
  assert.match(
    secondActivePage,
    new RegExp(`data-slot="pagination-summary"[^>]*>หน้า 2 จาก ${activeTotalPages}</p>`),
  );
  assert.match(
    secondActivePage,
    /<a\b(?=[^>]*aria-current="page")(?=[^>]*aria-label="หน้า 2")[^>]*>2<\/a>/,
  );
  assert.match(secondActivePage, /href="\/th\/back-office\/users\?status=ACTIVE"/);
  const lastActivePage =
    activeTotalPages === 2
      ? secondActivePage
      : await (
          await readAccounts(`/th/back-office/users?status=ACTIVE&page=${activeTotalPages}`)
        ).text();
  assert.match(lastActivePage, /<button\b(?=[^>]*aria-label="ถัดไป")(?=[^>]*disabled)[^>]*>/);
  const compactPage = await (
    await readAccounts("/th/back-office/users?status=ACTIVE&pageSize=10")
  ).text();
  assert.match(compactPage, /<option\b(?=[^>]*value="10")(?=[^>]*selected)[^>]*>10/);
  const compactTotalPages = Math.ceil(activeAccountCount / 10);
  assert.match(
    compactPage,
    new RegExp(`data-slot="pagination-summary"[^>]*>หน้า 1 จาก ${compactTotalPages}</p>`),
  );
  assert.match(
    compactPage,
    /<a\b(?=[^>]*aria-label="หน้า 2")(?=[^>]*href="\/th\/back-office\/users\?status=ACTIVE&amp;page=2&amp;pageSize=10")[^>]*>2<\/a>/,
  );
  assert.equal((compactPage.match(/aria-label="ปิดใช้งาน [^"]+"/g) ?? []).length, 10);
  assert.match(
    compactPage,
    /href="\/th\/back-office\/users\?status=ACTIVE&amp;page=2&amp;pageSize=10"/,
  );
  assert.match(compactPage, /href="\/th\/back-office\/users\?status=INVITED&amp;pageSize=10"/);
  const compactSecondPage = await (
    await readAccounts("/th/back-office/users?status=ACTIVE&page=2&pageSize=10")
  ).text();
  assert.match(compactSecondPage, /<tbody\b[^>]*><tr\b[^>]*><td\b[^>]*>11<\/td>/);
  const invalidPageSize = await (await readAccounts("/th/back-office/users?pageSize=30")).text();
  assert.match(invalidPageSize, /ลิงก์ตัวกรองหรือเลขหน้าไม่ถูกต้อง/);
  const pastEnd = await fetch(web + "/th/back-office/users?status=ACTIVE&page=1000&pageSize=10", {
    redirect: "manual",
    headers: { cookie: adminCookie },
  });
  const lastPagePath = `/th/back-office/users?status=ACTIVE&page=${compactTotalPages}&pageSize=10`;
  if (pastEnd.status === 307) {
    assert.equal(pastEnd.headers.get("location"), lastPagePath);
  } else {
    assert.equal(pastEnd.status, 200);
    const refresh = (await pastEnd.text()).match(/<meta\b[^>]*http-equiv="refresh"[^>]*>/i)?.[0];
    assert.ok(
      refresh?.replaceAll("&amp;", "&").includes(lastPagePath),
      "Expected a refresh to the last available page",
    );
  }
  console.log("Back Office account list smoke passed");

  const targetLogin = await requestLogin(web, { email: statusTargetEmail, password });
  assert.equal(targetLogin.status, 204);
  const targetCookie = targetLogin.headers.get("set-cookie").split(";", 1)[0];
  const patchAccount = (session, origin, body) =>
    fetch(web + `/api/users/${statusTargetId}/status`, {
      method: "PATCH",
      headers: {
        origin,
        "content-type": "application/json",
        ...(session && { cookie: session }),
      },
      body: JSON.stringify(body),
    });
  assert.equal((await patchAccount(undefined, web, { status: "DISABLED" })).status, 401);
  assert.equal(
    (await patchAccount(adminCookie, "https://cross-origin.invalid", { status: "DISABLED" }))
      .status,
    403,
  );
  assert.equal((await patchAccount(cookie, web, { status: "DISABLED" })).status, 403);
  assert.equal((await patchAccount(adminCookie, web, { status: "INVITED" })).status, 400);
  const deactivated = await patchAccount(adminCookie, web, { status: "DISABLED" });
  assert.equal(deactivated.status, 204);
  assert.match(deactivated.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await fetch(portal, { headers: { cookie: targetCookie }, redirect: "manual" })).headers.get(
      "location",
    ),
    "/th/back-office/sign-in",
  );
  const disabledPage = await (await readAccounts("/th/back-office/users?status=DISABLED")).text();
  assert.match(disabledPage, /aria-label="เปิดใช้งาน Status change fixture"/);
  assert.equal((await patchAccount(adminCookie, web, { status: "ACTIVE" })).status, 204);
  assert.equal((await requestLogin(web, { email: statusTargetEmail, password })).status, 204);
  console.log("Back Office account status smoke passed");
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
  const revokedList = await fetch(accountList, {
    headers: { cookie: newCookie },
    redirect: "manual",
  });
  assert.equal(revokedList.headers.get("location"), "/th/back-office/sign-in");
  console.log("Back Office sign-in and logout smoke passed");

  const invitationPage = web + "/th/back-office/accept-invitation";
  const invitationHtml = await (await available(invitationPage)).text();
  assert.match(invitationHtml, /ตั้งรหัสผ่านสำหรับบัญชีของคุณ/);
  assert.match(invitationHtml, /noindex, nofollow/);
  assert.ok(!invitationHtml.includes(invitationToken));
  const invitationBody = JSON.stringify({ token: invitationToken, password });
  const accept = (origin, contentType = "application/json") =>
    fetch(web + "/api/auth/accept-invitation", {
      method: "POST",
      headers: { origin, "content-type": contentType },
      body: invitationBody,
    });
  assert.equal((await accept("https://cross-origin.invalid")).status, 403);
  assert.equal((await accept(web, "text/plain")).status, 415);
  const accepted = await accept(web);
  assert.equal(accepted.status, 204);
  assert.equal(accepted.headers.get("cache-control"), "no-store");
  assert.equal(accepted.headers.get("set-cookie"), null);
  assert.equal((await accept(web)).status, 401);
  const invitationSuccess = await (await available(signIn + "?invitation=accepted")).text();
  assert.match(invitationSuccess, /ตั้งรหัสผ่านแล้ว/);
  assert.equal((await requestLogin(web, { email: invitedEmail, password })).status, 204);
  console.log("Back Office invitation acceptance smoke passed");

  const requestReset = (address, origin = web) =>
    fetch(web + "/api/auth/password-reset/request", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ email: address }),
    });
  assert.match(signInHtml, /href="\/th\/back-office\/forgot-password"/);
  const forgotPage = await (await available(web + "/th/back-office/forgot-password")).text();
  assert.match(forgotPage, /ลืมรหัสผ่าน/);
  assert.equal((await requestReset(resetEmail, "https://cross-origin.invalid")).status, 403);
  for (const address of [resetEmail, `${randomUUID()}@example.test`]) {
    const requested = await requestReset(address);
    assert.equal(requested.status, 202);
    assert.equal(requested.headers.get("cache-control"), "no-store");
    assert.equal(requested.headers.get("set-cookie"), null);
    assert.equal(await requested.text(), "");
  }

  const resetPage = await (await available(web + "/th/back-office/reset-password")).text();
  assert.match(resetPage, /ตั้งรหัสผ่านใหม่/);
  assert.match(resetPage, /noindex, nofollow/);
  assert.ok(!resetPage.includes(resetToken));
  const sessionBeforeReset = await requestLogin(web, { email: resetEmail, password });
  assert.equal(sessionBeforeReset.status, 204);
  const resetCookie = sessionBeforeReset.headers.get("set-cookie").split(";", 1)[0];
  const newPassword = randomBytes(24).toString("base64url");
  const completeReset = (origin) =>
    fetch(web + "/api/auth/password-reset/complete", {
      method: "POST",
      headers: { origin, "content-type": "application/json", cookie: resetCookie },
      body: JSON.stringify({ token: resetToken, password: newPassword }),
    });
  assert.equal((await completeReset("https://cross-origin.invalid")).status, 403);
  const completedReset = await completeReset(web);
  assert.equal(completedReset.status, 204);
  assert.match(completedReset.headers.get("set-cookie"), /Max-Age=0/i);
  assert.equal((await completeReset(web)).status, 401);
  assert.equal(
    (await fetch(portal, { headers: { cookie: resetCookie }, redirect: "manual" })).headers.get(
      "location",
    ),
    "/th/back-office/sign-in",
  );
  assert.equal((await requestLogin(web, { email: resetEmail, password })).status, 401);
  assert.equal((await requestLogin(web, { email: resetEmail, password: newPassword })).status, 204);
  assert.match(
    await (await available(signIn + "?passwordReset=complete")).text(),
    /เปลี่ยนรหัสผ่านแล้ว/,
  );
  console.log("Back Office password reset smoke passed");

  const newAccountPage = web + "/th/back-office/users/new";
  const formHtml = await (await fetch(newAccountPage, { headers: { cookie: adminCookie } })).text();
  assert.match(formHtml, /เพิ่มบัญชี/);
  assert.match(formHtml, /id="create-account-email"/);
  assert.match(formHtml, /<option\b[^>]*\bvalue="manager"/);
  assert.match(formHtml, /<option\b[^>]*\bvalue="agent"/);
  assert.doesNotMatch(formHtml, /<option\b[^>]*\bvalue="admin"/);
  const viewerLogin = await requestLogin(web, { email: invitedEmail, password });
  assert.equal(viewerLogin.status, 204);
  const viewerCookie = viewerLogin.headers.get("set-cookie").split(";", 1)[0];
  const forbiddenForm = await (
    await fetch(newAccountPage, { headers: { cookie: viewerCookie } })
  ).text();
  assert.doesNotMatch(forbiddenForm, /id="create-account-email"/);
  const createEmail = `${randomUUID()}@example.test`;
  const createName = "New account smoke fixture";
  const create = (origin, session, role = "agent") =>
    fetch(web + "/api/users", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(session && { cookie: session }) },
      body: JSON.stringify({ email: createEmail, displayName: createName, role }),
    });
  assert.equal((await create("https://cross-origin.invalid", adminCookie)).status, 403);
  assert.equal((await create(web)).status, 401);
  assert.equal((await create(web, adminCookie, "admin")).status, 403);
  const createdAccount = await create(web, adminCookie);
  assert.equal(createdAccount.status, 201);
  assert.equal(createdAccount.headers.get("cache-control"), "no-store");
  assert.equal(await createdAccount.text(), "");
  assert.equal((await create(web, adminCookie)).status, 409);
  const createdList = await (
    await readAccounts("/th/back-office/users?status=INVITED&created=1")
  ).text();
  assert.ok(createdList.includes(createEmail));
  assert.match(createdList, /เพิ่มบัญชีแล้ว บัญชีอยู่ในสถานะรอรับคำเชิญ/);
  assert.match(createdList, /aria-label="ออกคำเชิญ New account smoke fixture"/);
  console.log("Back Office account creation smoke passed");

  const auditPath = "/th/back-office/audit-events";
  const auditGuest = await fetch(web + auditPath, { redirect: "manual" });
  assert.equal(auditGuest.headers.get("location"), "/th/back-office/sign-in");
  const auditPage = await readAccounts(auditPath);
  assert.equal(auditPage.status, 200);
  assert.match(auditPage.headers.get("cache-control"), /no-store/);
  const auditHtml = await auditPage.text();
  assert.match(auditHtml, /<table[^>]*ประวัติการจัดการบัญชี/);
  assert.match(auditHtml, /<time dateTime=/i);
  assert.match(auditHtml, /ออกคำเชิญ/);
  const auditCells = Array.from(auditHtml.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs), ([, cell]) => cell);
  assert.ok(auditCells.some((cell) => cell.includes("Account list administrator")));
  assert.ok(auditCells.some((cell) => cell.includes("New account smoke fixture")));
  assert.doesNotMatch(auditCells.join(" "), /[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/i);
  assert.doesNotMatch(auditHtml, /ตั้งรหัสผ่านใหม่/);
  assert.ok(!auditHtml.includes(createEmail));
  const auditForbidden = await fetch(web + auditPath, { headers: { cookie: viewerCookie } });
  const auditForbiddenHtml = await auditForbidden.text();
  assert.match(auditForbiddenHtml, /คุณไม่มีสิทธิ์ดูประวัติการจัดการบัญชี/);
  assert.doesNotMatch(auditForbiddenHtml, /<table/);
  const invalidAudit = await (await readAccounts(auditPath + "?page=1&page=2")).text();
  assert.match(invalidAudit, /เลขหน้าหรือจำนวนรายการต่อหน้าไม่ถูกต้อง/);
  const auditEnglish = await fetch(web + auditPath.replace("/th/", "/en/"), { redirect: "manual" });
  assert.equal(auditEnglish.status, 308);
  assert.equal(auditEnglish.headers.get("location"), auditPath);
  console.log("Back Office Audit Events smoke passed");

  const roleEndpoint = web + `/api/users/${invitationTargetId}/role`;
  function changeRole(origin, role, cookie) {
    return fetch(roleEndpoint, {
      method: "PATCH",
      headers: { origin, "content-type": "application/json", ...(cookie && { cookie }) },
      body: JSON.stringify({ role }),
    });
  }
  assert.match(invitedHtml, /aria-label="เปลี่ยนบทบาท Invitation issuance fixture"/);
  assert.equal(
    (await changeRole("https://cross-origin.invalid", "manager", adminCookie)).status,
    403,
  );
  assert.equal((await changeRole(web, "manager")).status, 401);
  assert.equal((await changeRole(web, "manager", viewerCookie)).status, 403);
  assert.equal((await changeRole(web, "admin", adminCookie)).status, 403);
  const roleChange = await changeRole(web, "manager", adminCookie);
  assert.equal(roleChange.status, 204);
  assert.equal(roleChange.headers.get("cache-control"), "no-store");
  const updatedList = await (
    await fetch(api + "/api/v1/admin/users?status=INVITED&pageSize=100", {
      headers: { authorization: `Bearer ${adminCookie.slice(adminCookie.indexOf("=") + 1)}` },
    })
  ).json();
  const changedAccount = updatedList.items.find(({ id }) => id === invitationTargetId);
  assert.equal(changedAccount.role, "manager");
  assert.deepEqual(changedAccount.availableRoles, ["agent"]);
  assert.equal(changedAccount.canIssueInvitation, true);
  assert.equal(changedAccount.cancellableInvitationId, undefined);
  console.log("Back Office role change smoke passed");

  const grantPath = `/api/users/${invitationTargetId}/property-schema-grant`;
  const grantHeaders = { origin: web, cookie: adminCookie, "content-type": "application/json" };
  const grantBody = { mode: "DENY", expectedOverride: "DEFAULT" };
  const getGrant = (cookie) => fetch(web + grantPath, { headers: cookie ? { cookie } : {} });
  const putGrant = (body, headers = grantHeaders) =>
    fetch(web + grantPath, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  assert.equal((await getGrant()).status, 401);
  assert.equal((await getGrant(viewerCookie)).status, 403);
  assert.equal(
    (await putGrant(grantBody, { ...grantHeaders, origin: "https://cross-origin.invalid" })).status,
    403,
  );
  assert.equal(
    (await putGrant(grantBody, { origin: web, "content-type": "application/json" })).status,
    401,
  );
  assert.equal((await putGrant(grantBody, { ...grantHeaders, cookie: viewerCookie })).status, 403);
  assert.equal((await putGrant(grantBody, { origin: web, cookie: adminCookie })).status, 415);
  assert.equal((await putGrant({ ...grantBody, padding: "x".repeat(300) })).status, 413);
  assert.equal((await putGrant({ ...grantBody, capabilityKey: "user.role.manage" })).status, 400);
  assert.equal((await putGrant({ ...grantBody, mode: "ALLOW" })).status, 400);
  const grantBefore = await getGrant(adminCookie);
  assert.equal(grantBefore.status, 200);
  assert.equal(grantBefore.headers.get("cache-control"), "no-store");
  const grantView = await grantBefore.json();
  assert.deepEqual(Object.keys(grantView).sort(), [
    "displayName",
    "effective",
    "email",
    "override",
    "roleDefault",
    "status",
  ]);
  assert.equal(grantView.override, "DEFAULT");
  assert.ok(
    (
      await (await readAccounts("/th/back-office/users?status=INVITED&pageSize=100")).text()
    ).includes("สิทธิ์โครงสร้างทรัพย์"),
  );
  const deniedGrant = await putGrant(grantBody);
  assert.equal(deniedGrant.status, 204);
  assert.equal(await deniedGrant.text(), "");
  assert.equal(deniedGrant.headers.get("cache-control"), "no-store");
  assert.equal((await (await getGrant(adminCookie)).json()).override, "DENY");
  assert.equal((await putGrant({ mode: "DEFAULT", expectedOverride: "DEFAULT" })).status, 409);
  assert.equal((await putGrant({ mode: "DEFAULT", expectedOverride: "DENY" })).status, 204);
  assert.equal((await (await getGrant(adminCookie)).json()).override, "DEFAULT");
  assert.ok((await (await readAccounts(auditPath)).text()).includes("เปลี่ยนสิทธิ์โครงสร้างทรัพย์"));
  console.log("Back Office Property Schema User Grant smoke passed");

  const typePath = "/th/back-office/property-types";
  const guestTypes = await fetch(web + typePath, { redirect: "manual" });
  assert.equal(guestTypes.headers.get("location"), "/th/back-office/sign-in");
  const typeForm = await (await readAccounts(typePath + "/new")).text();
  assert.match(typeForm, /id="property-type-nameTh"/);
  assert.match(typeForm, /id="property-type-nameEn"/);
  assert.match(typeForm, /id="property-type-group"/);
  const forbiddenTypes = await (
    await fetch(web + typePath, { headers: { cookie: viewerCookie } })
  ).text();
  assert.match(forbiddenTypes, /คุณไม่มีสิทธิ์จัดการประเภททรัพย์/);
  const typeKey = `smoke-${randomUUID()}`;
  const typeName = `ประเภททดสอบ ${randomUUID()}`;
  const postType = (origin, session) =>
    fetch(web + "/api/property-types", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(session && { cookie: session }) },
      body: JSON.stringify({
        key: typeKey,
        group: "LAND",
        nameTh: typeName,
        nameEn: "Land smoke fixture",
      }),
    });
  assert.equal((await postType("https://invalid-origin.test", adminCookie)).status, 403);
  assert.equal((await postType(web)).status, 401);
  assert.equal((await postType(web, viewerCookie)).status, 403);
  const savedType = await postType(web, adminCookie);
  assert.equal(savedType.status, 201);
  assert.equal(savedType.headers.get("cache-control"), "no-store");
  assert.equal((await postType(web, adminCookie)).status, 409);
  const typeList = await (await readAccounts(typePath + "?created=1")).text();
  assert.ok(typeList.includes(typeName));
  assert.ok(typeList.includes(typeKey));
  assert.match(typeList, /เพิ่มประเภททรัพย์แล้ว/);
  assert.match(typeList, /ที่ดิน/);
  console.log("Back Office Property Types smoke passed");
  const readTypes = async () =>
    (
      await fetch(api + "/api/v1/admin/property-types?pageSize=100", {
        headers: { authorization: `Bearer ${adminCookie.slice(adminCookie.indexOf("=") + 1)}` },
      })
    ).json();
  const typeRecord = (await readTypes()).items.find(({ key }) => key === typeKey);
  assert.ok(typeRecord);
  assert.ok(typeList.includes(`aria-label="แก้ไขประเภททรัพย์ ${typeName}"`));
  const patchType = (origin, cookie, changes) =>
    fetch(web + `/api/property-types/${typeRecord.id}`, {
      method: "PATCH",
      headers: { origin, "content-type": "application/json", ...(cookie && { cookie }) },
      body: JSON.stringify(changes),
    });
  assert.equal(
    (await patchType("https://invalid-origin.test", adminCookie, { nameEn: "Updated" })).status,
    403,
  );
  assert.equal((await patchType(web, undefined, { nameEn: "Updated" })).status, 401);
  assert.equal((await patchType(web, viewerCookie, { nameEn: "Updated" })).status, 403);
  assert.equal((await patchType(web, adminCookie, { key: "changed-key" })).status, 400);
  const typeUpdated = await patchType(web, adminCookie, { nameEn: "Updated Land smoke" });
  assert.equal(typeUpdated.status, 204);
  assert.equal(typeUpdated.headers.get("cache-control"), "no-store");
  const finalType = (await readTypes()).items.find(({ id }) => id === typeRecord.id);
  assert.equal(finalType.key, typeKey);
  assert.equal(finalType.nameTh, typeName);
  assert.equal(finalType.nameEn, "Updated Land smoke");
  assert.ok((await (await readAccounts(typePath)).text()).includes("Updated Land smoke"));
  console.log("Back Office Property Type editing smoke passed");
  const attributesPath = "/th/back-office/attribute-definitions";
  assert.equal(
    (await fetch(web + attributesPath, { redirect: "manual" })).headers.get("location"),
    "/th/back-office/sign-in",
  );
  const legacyAttributes = await fetch(web + "/en/back-office/attribute-definitions?pageSize=10", {
    redirect: "manual",
  });
  assert.equal(legacyAttributes.status, 308);
  assert.equal(legacyAttributes.headers.get("location"), attributesPath + "?pageSize=10");
  const forbiddenAttributes = await (
    await fetch(web + attributesPath, { headers: { cookie: viewerCookie } })
  ).text();
  assert.match(forbiddenAttributes, /คุณไม่มีสิทธิ์จัดการฟิลด์เฉพาะทรัพย์/);
  for (let index = 0; index < 12; index++) {
    const response = await fetch(api + "/api/v1/admin/attribute-definitions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${adminCookie.slice(adminCookie.indexOf("=") + 1)}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        key: `smoke-${randomUUID()}`,
        labelTh: `ฟิลด์ทดสอบ ${String(index).padStart(2, "0")}`,
        labelEn: `Attribute UI smoke ${index}`,
        dataType: index === 11 ? "MULTI_SELECT" : "BOOLEAN",
        propertyTypeIds: [typeRecord.id],
        ...(index === 11 && {
          options: [{ key: "garden", labelTh: "สวนส่วนกลางทดสอบ", labelEn: "Smoke garden" }],
          validation: { maxSelected: 1 },
        }),
      }),
    });
    assert.equal(response.status, 201);
  }
  const attributesResponse = await readAccounts(attributesPath + "?pageSize=10");
  assert.match(attributesResponse.headers.get("cache-control"), /no-store/);
  const attributesHtml = await attributesResponse.text();
  assert.match(attributesHtml, /noindex, nofollow/);
  assert.match(attributesHtml, /กำลังโหลดฟิลด์เฉพาะทรัพย์/);
  assert.match(attributesHtml, /data-slot="skeleton"/);
  assert.match(attributesHtml, /ฟิลด์ทดสอบ 11/);
  assert.match(attributesHtml, /สวนส่วนกลางทดสอบ/);
  assert.match(attributesHtml, /aria-label="ดูรายละเอียด ฟิลด์ทดสอบ 11"/);
  assert.ok(!attributesHtml.includes(adminCookie.slice(adminCookie.indexOf("=") + 1)));
  assert.ok(
    !attributesHtml.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/)?.[1].includes(typeRecord.id),
  );
  assert.match(
    await (await readAccounts(attributesPath + "?pageSize=10&page=2")).text(),
    /<tbody\b[^>]*><tr\b[^>]*><td\b[^>]*>11<\/td>/,
  );
  assert.match(
    await (await readAccounts(attributesPath + "?pageSize=30")).text(),
    /เลขหน้าหรือจำนวนรายการต่อหน้าไม่ถูกต้อง/,
  );
  const attributeFixtureDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const activeDefinitionIds = await attributeFixtureDb.attributeDefinition.findMany({
    where: { deprecatedAt: null },
    select: { id: true },
  });
  try {
    await attributeFixtureDb.attributeDefinition.updateMany({
      where: { id: { in: activeDefinitionIds.map((item) => item.id) } },
      data: { deprecatedAt: new Date() },
    });
    assert.match(await (await readAccounts(attributesPath)).text(), /ยังไม่มีฟิลด์เฉพาะทรัพย์/);
  } finally {
    await attributeFixtureDb.attributeDefinition.updateMany({
      where: { id: { in: activeDefinitionIds.map((item) => item.id) } },
      data: { deprecatedAt: null },
    });
    await attributeFixtureDb.$disconnect();
  }
  assert.ok(!(await (await fetch(web + "/th")).text()).includes("Attribute UI smoke"));
  console.log("Back Office Attribute Definition list smoke passed");
  const createAttributePath = attributesPath + "/new";
  assert.equal(
    (await fetch(web + createAttributePath, { redirect: "manual" })).headers.get("location"),
    "/th/back-office/sign-in",
  );
  const forbiddenCreate = await (
    await fetch(web + createAttributePath, { headers: { cookie: viewerCookie } })
  ).text();
  assert.match(forbiddenCreate, /คุณไม่มีสิทธิ์จัดการฟิลด์เฉพาะทรัพย์/);
  assert.ok(!forbiddenCreate.includes('id="attribute-key"'));
  const createAttributePage = await readAccounts(createAttributePath);
  assert.match(createAttributePage.headers.get("cache-control"), /no-store/);
  const createAttributeHtml = await createAttributePage.text();
  assert.match(createAttributeHtml, /เพิ่มฟิลด์เฉพาะทรัพย์/);
  assert.match(createAttributeHtml, /id="attribute-key"/);
  assert.match(createAttributeHtml, /data-slot="checkbox"/);
  assert.match(createAttributeHtml, /noindex, nofollow/);
  for (const [cookie, status] of [
    [undefined, 401],
    [viewerCookie, 403],
  ]) {
    assert.equal(
      (await fetch(web + "/api/property-types?pageSize=25", { headers: cookie ? { cookie } : {} }))
        .status,
      status,
    );
  }
  for (const query of ["?page=1&page=2", "?pageSize=3", "?extra=1"])
    assert.equal(
      (await fetch(web + "/api/property-types" + query, { headers: { cookie: adminCookie } }))
        .status,
      400,
    );
  const pickerResult = await fetch(web + "/api/property-types?pageSize=25", {
    headers: { cookie: adminCookie },
  });
  assert.equal(pickerResult.status, 200);
  assert.equal(pickerResult.headers.get("cache-control"), "no-store");
  const pickerData = await pickerResult.json();
  assert.ok(pickerData.items.length > 0);
  assert.deepEqual(Object.keys(pickerData.items[0]).sort(), ["id", "nameEn", "nameTh"]);
  const attributeBody = {
    key: `smoke-${randomUUID()}`,
    labelTh: "ฟิลด์สร้างจาก BFF",
    labelEn: "BFF Attribute",
    dataType: "MULTI_SELECT",
    propertyTypeIds: [typeRecord.id],
    options: [{ key: "garden", labelTh: "สวน", labelEn: "Garden" }],
  };
  const postAttribute = (origin, cookie, body = attributeBody, contentType = "application/json") =>
    fetch(web + "/api/attribute-definitions", {
      method: "POST",
      headers: { origin, "content-type": contentType, ...(cookie && { cookie }) },
      body: JSON.stringify(body),
    });
  assert.equal((await postAttribute("https://invalid-origin.test", adminCookie)).status, 403);
  assert.equal((await postAttribute(web, undefined)).status, 401);
  assert.equal((await postAttribute(web, viewerCookie)).status, 403);
  assert.equal((await postAttribute(web, adminCookie, attributeBody, "text/plain")).status, 415);
  assert.equal(
    (await postAttribute(web, adminCookie, { ...attributeBody, key: "status" })).status,
    400,
  );
  assert.equal(
    (await postAttribute(web, adminCookie, { ...attributeBody, createdById: randomUUID() })).status,
    400,
  );
  assert.equal(
    (await postAttribute(web, adminCookie, { ...attributeBody, sortOrder: 2147483648 })).status,
    400,
  );
  assert.equal(
    (await postAttribute(web, adminCookie, { ...attributeBody, labelTh: "a".repeat(100000) }))
      .status,
    413,
  );
  const createdAttribute = await postAttribute(web, adminCookie);
  assert.equal(createdAttribute.status, 201);
  assert.equal(createdAttribute.headers.get("cache-control"), "no-store");
  assert.equal(await createdAttribute.text(), "");
  assert.equal((await postAttribute(web, adminCookie)).status, 409);
  assert.match(
    await (await readAccounts(attributesPath + "?created=1")).text(),
    /เพิ่มฟิลด์เฉพาะทรัพย์แล้ว/,
  );
  console.log("Back Office Attribute Definition creation smoke passed");

  const forRevision = (
    await (
      await fetch(api + "/api/v1/admin/attribute-definitions?pageSize=100", {
        headers: { authorization: `Bearer ${adminCookie.slice(adminCookie.indexOf("=") + 1)}` },
      })
    ).json()
  ).items.find((item) => item.key === attributeBody.key);
  assert.ok(forRevision);
  const { key: _attributeKey, dataType: _attributeType, ...revisionSnapshot } = attributeBody;
  const revisionInput = {
    expectedVersion: forRevision.version,
    snapshot: { ...revisionSnapshot, labelEn: "Updated through Next BFF" },
  };
  const revisionPath = `/api/attribute-definitions/${forRevision.id}`;
  const revise = (
    cookie = adminCookie,
    body = revisionInput,
    origin = web,
    contentType = "application/json",
  ) =>
    fetch(web + revisionPath, {
      method: "PUT",
      headers: { origin, "content-type": contentType, ...(cookie && { cookie }) },
      body: JSON.stringify(body),
    });
  assert.equal(
    (await revise(undefined, revisionInput, "https://untrusted.example.test")).status,
    403,
  );
  assert.equal((await revise("")).status, 401);
  assert.equal((await revise(viewerCookie)).status, 403);
  assert.equal(
    (
      await revise(adminCookie, {
        ...revisionInput,
        snapshot: { ...revisionInput.snapshot, dataType: "TEXT" },
      })
    ).status,
    400,
  );
  assert.equal((await revise(adminCookie, revisionInput, web, "text/plain")).status, 415);
  assert.equal((await revise(adminCookie, { payload: "x".repeat(100000) })).status, 413);
  const revised = await revise();
  assert.equal(revised.status, 200);
  assert.equal(revised.headers.get("cache-control"), "no-store");
  assert.equal(await revised.text(), "");
  assert.equal((await revise()).status, 409);
  const revisionList = await (await readAccounts(attributesPath)).text();
  assert.match(revisionList, /Updated through Next BFF/);
  assert.match(revisionList, /แก้ไขฟิลด์/);
  console.log("Back Office Attribute Definition editing smoke passed");
  const deprecationPath = `/api/attribute-definitions/${forRevision.id}/deprecate`;
  const deprecationBody = { expectedVersion: forRevision.version + 1 };
  const retireAttribute = (
    origin = web,
    cookie = adminCookie,
    body = deprecationBody,
    path = deprecationPath,
    contentType = "application/json",
  ) =>
    fetch(web + path, {
      method: "POST",
      headers: { origin, "content-type": contentType, ...(cookie && { cookie }) },
      body: JSON.stringify(body),
    });
  assert.equal((await retireAttribute("https://cross-origin.invalid")).status, 403);
  assert.equal((await retireAttribute(web, "")).status, 401);
  assert.equal((await retireAttribute(web, viewerCookie)).status, 403);
  assert.equal((await retireAttribute(web, adminCookie, {})).status, 400);
  assert.equal(
    (await retireAttribute(web, adminCookie, { ...deprecationBody, actorId: randomUUID() })).status,
    400,
  );
  assert.equal((await retireAttribute(web, adminCookie, { expectedVersion: 1 })).status, 409);
  assert.equal(
    (await retireAttribute(web, adminCookie, { payload: "x".repeat(5000) })).status,
    413,
  );
  assert.equal(
    (await retireAttribute(web, adminCookie, deprecationBody, deprecationPath, "text/plain"))
      .status,
    415,
  );
  assert.equal(
    (
      await retireAttribute(
        web,
        adminCookie,
        deprecationBody,
        `/api/attribute-definitions/${randomUUID()}/deprecate`,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await retireAttribute(
        web,
        adminCookie,
        deprecationBody,
        "/api/attribute-definitions/invalid-uuid/deprecate",
      )
    ).status,
    400,
  );
  const retiredAttribute = await retireAttribute();
  assert.equal(retiredAttribute.status, 204);
  assert.equal(retiredAttribute.headers.get("cache-control"), "no-store");
  assert.equal(await retiredAttribute.text(), "");
  assert.equal((await retireAttribute()).status, 204);
  const retirementHtml = await (await readAccounts(attributesPath + "?deprecated=1")).text();
  assert.match(retirementHtml, /เลิกใช้ฟิลด์แล้ว ประวัติเวอร์ชันเดิมยังถูกเก็บไว้/);
  assert.ok(!retirementHtml.includes(attributeBody.key));
  const retirementPastEnd = await fetch(
    web + attributesPath + "?deprecated=1&page=1000&pageSize=10",
    { redirect: "manual", headers: { cookie: adminCookie } },
  );
  let retirementLocation;
  if (retirementPastEnd.status === 307)
    retirementLocation = retirementPastEnd.headers.get("location");
  else {
    assert.equal(retirementPastEnd.status, 200);
    const html = await retirementPastEnd.text();
    retirementLocation = html
      .match(/id="__next-page-redirect"[^>]*content="[^;]*;url=([^"]+)"/)?.[1]
      ?.replaceAll("&amp;", "&");
  }
  assert.ok(retirementLocation);
  assert.match(retirementLocation, /deprecated=1/);
  assert.match(retirementLocation, /pageSize=10/);
  assert.match(
    await (await readAccounts(retirementLocation)).text(),
    /เลิกใช้ฟิลด์แล้ว ประวัติเวอร์ชันเดิมยังถูกเก็บไว้/,
  );
  console.log("Back Office Attribute Definition deprecation smoke passed");
  assert.ok(
    (await (await readAccounts(typePath)).text()).includes(
      `aria-label="เก็บประเภททรัพย์เข้าคลัง ${typeName}"`,
    ),
  );
  const archiveType = (origin, cookie, id = typeRecord.id) =>
    fetch(web + `/api/property-types/${id}/archive`, {
      method: "POST",
      headers: { origin, ...(cookie && { cookie }) },
    });
  assert.equal((await archiveType("https://invalid-origin.test", adminCookie)).status, 403);
  assert.equal((await archiveType(web, undefined)).status, 401);
  assert.equal((await archiveType(web, viewerCookie)).status, 403);
  assert.equal((await archiveType(web, adminCookie, "invalid")).status, 400);
  assert.equal((await archiveType(web, adminCookie, randomUUID())).status, 404);
  const countBeforeArchive = (await readTypes()).totalItems;
  const typeArchived = await archiveType(web, adminCookie);
  assert.equal(typeArchived.status, 204);
  assert.equal(typeArchived.headers.get("cache-control"), "no-store");
  assert.equal(await typeArchived.text(), "");
  assert.equal((await archiveType(web, adminCookie)).status, 204);
  const afterArchive = await readTypes();
  assert.equal(afterArchive.totalItems, countBeforeArchive - 1);
  assert.equal(
    afterArchive.items.some(({ id }) => id === typeRecord.id),
    false,
  );
  const archivedList = await readAccounts(typePath + "?archived=1");
  const archivedHtml = await archivedList.text();
  assert.ok(archivedHtml.includes("เก็บประเภททรัพย์เข้าคลังแล้ว"));
  assert.ok(!archivedHtml.includes(`aria-label="เก็บประเภททรัพย์เข้าคลัง ${typeName}"`));
  const archiveLastPagePath = `${typePath}?archived=1${afterArchive.totalItems > 10 ? `&page=${Math.ceil(afterArchive.totalItems / 10)}` : ""}&pageSize=10`;
  const lastPage = await fetch(web + typePath + "?page=1000&pageSize=10&archived=1", {
    redirect: "manual",
    headers: { cookie: adminCookie },
  });
  if (lastPage.status === 307) {
    assert.equal(lastPage.headers.get("location"), archiveLastPagePath);
  } else {
    assert.equal(lastPage.status, 200);
    const refresh = (await lastPage.text()).match(/<meta\b[^>]*http-equiv="refresh"[^>]*>/i)?.[0];
    assert.ok(refresh?.replaceAll("&amp;", "&").includes(archiveLastPagePath));
  }
  assert.ok(
    (await (await readAccounts(archiveLastPagePath)).text()).includes("เก็บประเภททรัพย์เข้าคลังแล้ว"),
  );
  console.log("Back Office Property Type archive smoke passed");

  const catalogPath = "/th/back-office/properties";
  const catalogGuest = await fetch(web + catalogPath, { redirect: "manual" });
  if (catalogGuest.status === 307)
    assert.equal(catalogGuest.headers.get("location"), "/th/back-office/sign-in");
  else {
    assert.equal(catalogGuest.status, 200);
    const html = await catalogGuest.text();
    assert.match(html, /<meta\b[^>]*http-equiv="refresh"[^>]*sign-in/i);
    assert.doesNotMatch(html, /<td\b/);
  }
  assert.equal(
    (
      await fetch(web + catalogPath.replace("/th/", "/en/"), {
        redirect: "manual",
        headers: { cookie: adminCookie },
      })
    ).status,
    308,
  );
  const catalogTypeResponse = await fetch(api + "/api/v1/admin/property-types", {
    method: "POST",
    headers: {
      authorization: "Bearer " + adminCookie.slice(adminCookie.indexOf("=") + 1),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      key: "catalog-smoke-" + randomUUID(),
      group: "RESIDENTIAL",
      nameTh: "Demo ประเภท Catalog smoke",
      nameEn: "Demo Catalog smoke",
    }),
  });
  assert.equal(catalogTypeResponse.status, 201);
  const catalogType = await catalogTypeResponse.json();
  const catalogManagerLogin = await requestLogin(web, { email: catalogManagerEmail, password });
  assert.equal(catalogManagerLogin.status, 204);
  const catalogManagerCookie = catalogManagerLogin.headers.get("set-cookie").split(";", 1)[0];
  const catalogForm = await (
    await fetch(web + catalogPath + "/new", { headers: { cookie: catalogManagerCookie } })
  ).text();
  assert.match(catalogForm, /id="catalog-internalName"/);
  assert.match(catalogForm, /id="catalog-propertyTypeId"/);
  assert.match(catalogForm, /id="catalog-areaSqm"/);
  for (const field of ["bedrooms", "bathrooms", "floorLabel"])
    assert.ok(catalogForm.includes(`id="catalog-${field}"`));
  assert.match(catalogForm, /ข้อมูลห้องและชั้น/);
  assert.match(catalogForm, /id="catalog-contextMode"/);
  assert.match(catalogForm, /อยู่ในโครงการ โดยไม่ระบุอาคาร/);
  assert.match(catalogForm, /อยู่ในอาคาร/);
  assert.doesNotMatch(catalogForm, /id="catalog-directProjectId"/);
  assert.doesNotMatch(catalogForm, /<input[^>]*name="propertyCode"/);
  const deniedCatalog = await (
    await fetch(web + catalogPath, { headers: { cookie: viewerCookie } })
  ).text();
  assert.match(deniedCatalog, /ไม่มีสิทธิ์จัดการทะเบียนทรัพย์/);
  const catalogBody = {
    internalName: "Demo Catalog BFF smoke",
    propertyTypeId: catalogType.id,
    areaSqm: "35.125",
    legacyReference: "DEMO-REF",
    bedrooms: 0,
    bathrooms: null,
    floorLabel: " 12A ",
  };
  const postCatalog = (input, cookie = catalogManagerCookie, origin = web) =>
    fetch(web + "/api/properties", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(input),
    });
  assert.equal(
    (await postCatalog(catalogBody, undefined, "https://cross-origin.invalid")).status,
    403,
  );
  assert.equal((await postCatalog(catalogBody, "")).status, 401);
  assert.equal((await postCatalog(catalogBody, viewerCookie)).status, 403);
  assert.equal(
    (
      await fetch(web + "/api/properties", {
        method: "POST",
        headers: { origin: web, cookie: catalogManagerCookie },
        body: "{}",
      })
    ).status,
    415,
  );
  assert.equal((await postCatalog({ ...catalogBody, padding: "x".repeat(5000) })).status, 413);
  assert.equal((await postCatalog({ ...catalogBody, createdByName: "Forged" })).status, 400);
  assert.equal((await postCatalog({ ...catalogBody, areaSqm: 35.125 })).status, 400);
  assert.equal((await postCatalog({ ...catalogBody, propertyTypeId: randomUUID() })).status, 404);
  assert.equal((await postCatalog({ ...catalogBody, propertyTypeId: typeRecord.id })).status, 409);
  const savedCatalog = await postCatalog(catalogBody);
  assert.equal(savedCatalog.status, 201);
  assert.equal(await savedCatalog.text(), "");
  assert.equal(savedCatalog.headers.get("cache-control"), "no-store");
  const catalogHtml = await (await readAccounts(catalogPath + "?created=1&pageSize=100")).text();
  assert.match(catalogHtml, /บันทึกทรัพย์ฉบับร่างแล้ว/);
  assert.match(catalogHtml, /Demo Catalog BFF smoke/);
  assert.match(catalogHtml, /Catalog Manager smoke fixture/);
  assert.match(catalogHtml, /35\.125/);
  const catalogRow = Array.from(
    catalogHtml.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs),
    ([, value]) => value,
  ).find((row) => row.includes("Demo Catalog BFF smoke"));
  assert.ok(catalogRow);
  const cells = Array.from(catalogRow.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs), ([, value]) => value);
  assert.ok(
    cells.every(
      (cell) =>
        !/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i.test(
          cell.replace(/<[^>]*>/g, ""),
        ),
    ),
  );
  const optionsUrl = web + "/api/properties/type-choices?page=1&pageSize=25";
  assert.equal((await fetch(optionsUrl)).status, 401);
  assert.equal((await fetch(optionsUrl, { headers: { cookie: viewerCookie } })).status, 403);
  const catalogOptions = await fetch(optionsUrl, { headers: { cookie: catalogManagerCookie } });
  assert.equal(catalogOptions.status, 200);
  assert.equal(catalogOptions.headers.get("cache-control"), "no-store");
  const projection = await catalogOptions.json();
  assert.deepEqual(Object.keys(projection).sort(), ["items", "page", "totalPages"]);
  assert.ok(
    projection.items.every((item) => Object.keys(item).sort().join(",") === "id,nameEn,nameTh"),
  );
  assert.equal(
    (await fetch(optionsUrl + "&page=2", { headers: { cookie: catalogManagerCookie } })).status,
    400,
  );
  assert.match(
    await (await readAccounts(catalogPath + "?page=1&page=2")).text(),
    /ตัวเลือกหน้ารายการไม่ถูกต้อง/,
  );
  console.log("Back Office Property Catalog list/create smoke passed");

  const projectPath = "/th/back-office/projects";
  const projectForm = await (
    await fetch(web + projectPath + "/new", { headers: { cookie: catalogManagerCookie } })
  ).text();
  assert.match(projectForm, /id="project-nameTh"/);
  assert.match(projectForm, /id="project-nameEn"/);
  assert.doesNotMatch(projectForm, /<input[^>]*name="projectCode"/);
  assert.match(
    await (await fetch(web + projectPath, { headers: { cookie: viewerCookie } })).text(),
    /คุณไม่มีสิทธิ์จัดการโครงการ/,
  );
  assert.match(
    await (await fetch(web + projectPath + "/new", { headers: { cookie: viewerCookie } })).text(),
    /คุณไม่มีสิทธิ์จัดการโครงการ/,
  );
  const guestProject = await fetch(web + projectPath + "/new", { redirect: "manual" });
  if (guestProject.status === 307) assert.match(guestProject.headers.get("location"), /sign-in/);
  else {
    assert.equal(guestProject.status, 200);
    assert.match(await guestProject.text(), /http-equiv="refresh"[^>]*sign-in/);
  }
  const projectBody = { nameTh: "Demo โครงการ BFF smoke", nameEn: "Demo Project BFF smoke" };
  const postProject = (input, cookie = catalogManagerCookie, origin = web) =>
    fetch(web + "/api/projects", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(input),
    });
  assert.equal((await postProject(projectBody, "", "https://cross-origin.invalid")).status, 403);
  assert.equal((await postProject(projectBody, "")).status, 401);
  assert.equal((await postProject(projectBody, viewerCookie)).status, 403);
  assert.equal(
    (
      await fetch(web + "/api/projects", {
        method: "POST",
        headers: { origin: web, cookie: catalogManagerCookie },
        body: "{}",
      })
    ).status,
    415,
  );
  assert.equal((await postProject({ ...projectBody, padding: "x".repeat(5000) })).status, 413);
  for (const input of [
    { nameTh: "ไทย" },
    { nameEn: "English" },
    { ...projectBody, nameEn: " " },
    { ...projectBody, projectCode: "PJ-23456789" },
    { ...projectBody, createdById: randomUUID() },
  ])
    assert.equal((await postProject(input)).status, 400);
  const savedProject = await postProject(projectBody);
  assert.equal(savedProject.status, 201);
  assert.equal(await savedProject.text(), "");
  assert.equal(savedProject.headers.get("cache-control"), "no-store");
  const projectHtml = await (
    await fetch(web + projectPath + "?created=1&pageSize=100", {
      headers: { cookie: catalogManagerCookie },
    })
  ).text();
  assert.match(projectHtml, /บันทึกโครงการแล้ว/);
  assert.match(projectHtml, /Demo Project BFF smoke/);
  assert.match(projectHtml, /Catalog Manager smoke fixture/);
  const projectRow = Array.from(
    projectHtml.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs),
    ([, value]) => value,
  ).find((row) => row.includes("Demo Project BFF smoke"));
  assert.ok(projectRow);
  assert.doesNotMatch(
    projectRow,
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
  );
  assert.match(
    await (
      await fetch(web + projectPath + "?page=1&page=2", {
        headers: { cookie: catalogManagerCookie },
      })
    ).text(),
    /ตัวเลือกหน้ารายการไม่ถูกต้อง/,
  );
  assert.equal((await fetch(web + "/en/back-office/projects", { redirect: "manual" })).status, 308);
  console.log("Back Office Project list/create smoke passed");

  const buildingPath = "/th/back-office/buildings";
  const buildingForm = await (
    await fetch(web + buildingPath + "/new", { headers: { cookie: catalogManagerCookie } })
  ).text();
  for (const id of ["building-nameTh", "building-nameEn", "building-projectId"])
    assert.ok(buildingForm.includes(`id="${id}"`));
  assert.match(buildingForm, /อาคารเดี่ยว/);
  assert.doesNotMatch(buildingForm, /<input[^>]*name="buildingCode"/);
  for (const suffix of ["", "/new"])
    assert.match(
      await (
        await fetch(web + buildingPath + suffix, { headers: { cookie: viewerCookie } })
      ).text(),
      /คุณไม่มีสิทธิ์จัดการอาคาร/,
    );
  const guestBuilding = await fetch(web + buildingPath + "/new", { redirect: "manual" });
  if (guestBuilding.status === 307) assert.match(guestBuilding.headers.get("location"), /sign-in/);
  else {
    assert.equal(guestBuilding.status, 200);
    assert.match(await guestBuilding.text(), /http-equiv="refresh"[^>]*sign-in/);
  }
  const buildingOptionsUrl = web + "/api/buildings/project-choices?pageSize=100";
  assert.equal((await fetch(buildingOptionsUrl)).status, 401);
  assert.equal(
    (await fetch(buildingOptionsUrl, { headers: { cookie: viewerCookie } })).status,
    403,
  );
  const buildingOptions = await fetch(buildingOptionsUrl, {
    headers: { cookie: catalogManagerCookie },
  });
  assert.equal(buildingOptions.status, 200);
  assert.equal(buildingOptions.headers.get("cache-control"), "no-store");
  const buildingChoices = await buildingOptions.json();
  assert.deepEqual(Object.keys(buildingChoices).sort(), ["items", "page", "totalPages"]);
  assert.ok(
    buildingChoices.items.every((item) => Object.keys(item).sort().join(",") === "id,label"),
  );
  const buildingProject = buildingChoices.items.find((item) =>
    item.label.includes(projectBody.nameTh),
  );
  assert.ok(buildingProject);
  assert.equal(
    (
      await fetch(buildingOptionsUrl + "&page=1&page=2", {
        headers: { cookie: catalogManagerCookie },
      })
    ).status,
    400,
  );
  const buildingBody = {
    nameTh: "Demo อาคาร BFF smoke",
    nameEn: "Demo Building BFF smoke",
    projectId: buildingProject.id,
  };
  const postBuilding = (input, cookie = catalogManagerCookie, origin = web) =>
    fetch(web + "/api/buildings", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(input),
    });
  assert.equal((await postBuilding(buildingBody, "", "https://cross-origin.invalid")).status, 403);
  assert.equal((await postBuilding(buildingBody, "")).status, 401);
  assert.equal((await postBuilding(buildingBody, viewerCookie)).status, 403);
  assert.equal(
    (
      await fetch(web + "/api/buildings", {
        method: "POST",
        headers: { origin: web, cookie: catalogManagerCookie },
        body: "{}",
      })
    ).status,
    415,
  );
  assert.equal((await postBuilding({ ...buildingBody, padding: "x".repeat(5000) })).status, 413);
  for (const input of [
    { nameTh: "ไทย" },
    { ...buildingBody, nameEn: " " },
    { ...buildingBody, projectId: "bad" },
    { ...buildingBody, buildingCode: "BL-23456789" },
    { ...buildingBody, createdById: randomUUID() },
  ])
    assert.equal((await postBuilding(input)).status, 400);
  assert.equal((await postBuilding({ ...buildingBody, projectId: randomUUID() })).status, 404);
  const savedBuilding = await postBuilding(buildingBody);
  assert.equal(savedBuilding.status, 201);
  assert.equal(await savedBuilding.text(), "");
  assert.equal(savedBuilding.headers.get("cache-control"), "no-store");
  assert.equal(
    (
      await postBuilding({
        nameTh: "Demo อาคารเดี่ยว BFF",
        nameEn: "Demo Standalone BFF",
        projectId: null,
      })
    ).status,
    201,
  );
  const buildingFixtureDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const propertyContextOptions = {};
  for (const kind of ["project", "building"]) {
    const path = web + `/api/properties/${kind}-choices?pageSize=100`;
    assert.equal((await fetch(path)).status, 401);
    assert.equal((await fetch(path, { headers: { cookie: viewerCookie } })).status, 403);
    const response = await fetch(path, { headers: { cookie: catalogManagerCookie } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const page = await response.json();
    assert.deepEqual(Object.keys(page).sort(), ["items", "page", "totalPages"]);
    assert.ok(page.items.every((item) => Object.keys(item).sort().join(",") === "id,label"));
    propertyContextOptions[kind] = page.items;
    for (const query of ["&page=0", "&page=1001", "&page=1&page=2", "&search=x"]) {
      assert.equal(
        (await fetch(path + query, { headers: { cookie: catalogManagerCookie } })).status,
        400,
      );
    }
  }
  const propertyProjectChoice = propertyContextOptions.project.find(
    (item) => item.id === buildingProject.id,
  );
  const propertyLinkedChoice = propertyContextOptions.building.find((item) =>
    item.label.includes(buildingBody.nameTh),
  );
  const propertyAloneChoice = propertyContextOptions.building.find((item) =>
    item.label.includes("Demo อาคารเดี่ยว BFF"),
  );
  assert.ok(propertyProjectChoice && propertyLinkedChoice && propertyAloneChoice);
  assert.ok(propertyLinkedChoice.label.includes(projectBody.nameTh));
  assert.ok(propertyAloneChoice.label.includes("อาคารเดี่ยว — ไม่มีโครงการ"));
  for (const [mode, references] of [
    ["direct Project", { directProjectId: propertyProjectChoice.id }],
    ["Building in Project", { buildingId: propertyLinkedChoice.id }],
    ["standalone Building", { buildingId: propertyAloneChoice.id }],
  ]) {
    const response = await postCatalog({
      ...catalogBody,
      internalName: "Demo Context BFF " + mode,
      ...references,
    });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(await response.text(), "");
  }
  assert.equal(
    (
      await postCatalog({
        ...catalogBody,
        directProjectId: propertyProjectChoice.id,
        buildingId: propertyLinkedChoice.id,
      })
    ).status,
    400,
  );
  assert.equal((await postCatalog({ ...catalogBody, directProjectId: randomUUID() })).status, 404);
  assert.equal((await postCatalog({ ...catalogBody, buildingId: randomUUID() })).status, 404);
  try {
    await buildingFixtureDb.project.update({
      where: { id: buildingProject.id },
      data: { archivedAt: new Date() },
    });
  } finally {
    await buildingFixtureDb.$disconnect();
  }
  assert.equal((await postBuilding(buildingBody)).status, 409);
  assert.equal(
    (await postCatalog({ ...catalogBody, directProjectId: propertyProjectChoice.id })).status,
    409,
  );
  assert.equal(
    (await postCatalog({ ...catalogBody, buildingId: propertyLinkedChoice.id })).status,
    409,
  );
  const eligibleBuildings = await (
    await fetch(web + "/api/properties/building-choices?pageSize=100", {
      headers: { cookie: catalogManagerCookie },
    })
  ).json();
  assert.ok(!eligibleBuildings.items.some((item) => item.id === propertyLinkedChoice.id));
  const contextHtml = await (await readAccounts(catalogPath + "?pageSize=100")).text();
  assert.match(contextHtml, /โครงการ \/ อาคาร/);
  for (const mode of ["direct Project", "Building in Project", "standalone Building"]) {
    const row = Array.from(
      contextHtml.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs),
      ([, value]) => value,
    ).find((value) => value.includes("Demo Context BFF " + mode));
    assert.ok(row);
    assert.doesNotMatch(
      row.replace(/<[^>]*>/g, ""),
      /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
    );
    if (mode !== "standalone Building") {
      assert.ok(row.includes(projectBody.nameTh));
      assert.ok(row.includes("คงข้อมูลอ้างอิงเดิม"));
    } else assert.ok(row.includes("อาคารเดี่ยว — ไม่มีโครงการ"));
    if (mode === "Building in Project") assert.ok(row.includes(buildingBody.nameTh));
  }
  console.log("Back Office Property context create/list/choice smoke passed");
  const buildingHtml = await (
    await fetch(web + buildingPath + "?created=1&pageSize=100", {
      headers: { cookie: catalogManagerCookie },
    })
  ).text();
  assert.match(buildingHtml, /บันทึกอาคารแล้ว/);
  assert.match(buildingHtml, /Demo Building BFF smoke/);
  assert.match(buildingHtml, /โครงการเลิกใช้แล้ว/);
  assert.match(buildingHtml, /Catalog Manager smoke fixture/);
  const buildingRow = Array.from(
    buildingHtml.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs),
    ([, value]) => value,
  ).find((row) => row.includes("Demo Building BFF smoke"));
  assert.ok(buildingRow);
  assert.doesNotMatch(
    buildingRow,
    /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i,
  );
  assert.match(
    await (
      await fetch(web + buildingPath + "?page=1&page=2", {
        headers: { cookie: catalogManagerCookie },
      })
    ).text(),
    /ตัวเลือกหน้ารายการไม่ถูกต้อง/,
  );
  assert.equal(
    (await fetch(web + "/en/back-office/buildings", { redirect: "manual" })).status,
    308,
  );
  const emptyBuildingDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  const activeBuildingRows = await emptyBuildingDb.building.findMany({
    where: { archivedAt: null },
    select: { id: true, updatedAt: true },
  });
  const activeProjectRows = await emptyBuildingDb.project.findMany({
    where: { archivedAt: null },
    select: { id: true, updatedAt: true },
  });
  try {
    await emptyBuildingDb.building.updateMany({
      where: { id: { in: activeBuildingRows.map((row) => row.id) } },
      data: { archivedAt: new Date() },
    });
    assert.match(
      await (await fetch(web + buildingPath, { headers: { cookie: catalogManagerCookie } })).text(),
      /ยังไม่มีอาคาร/,
    );
    await emptyBuildingDb.project.updateMany({
      where: { id: { in: activeProjectRows.map((row) => row.id) } },
      data: { archivedAt: new Date() },
    });
    const noProjectsForm = await (
      await fetch(web + buildingPath + "/new", { headers: { cookie: catalogManagerCookie } })
    ).text();
    assert.match(noProjectsForm, /ไม่มีโครงการให้เลือก/);
    assert.match(noProjectsForm, /id="building-nameTh"/);
    assert.match(noProjectsForm, /data-slot="skeleton"/);
    assert.match(noProjectsForm, /กำลังโหลดอาคาร/);
  } finally {
    for (const row of activeProjectRows)
      await emptyBuildingDb.project.update({
        where: { id: row.id },
        data: { archivedAt: null, updatedAt: row.updatedAt },
      });
    for (const row of activeBuildingRows)
      await emptyBuildingDb.building.update({
        where: { id: row.id },
        data: { archivedAt: null, updatedAt: row.updatedAt },
      });
    await emptyBuildingDb.$disconnect();
  }
  console.log("Back Office Building list/create smoke passed");

  const editHeaders = {
    authorization: "Bearer " + catalogManagerCookie.slice(catalogManagerCookie.indexOf("=") + 1),
  };
  const catalogRecords = await (
    await fetch(api + "/api/v1/admin/properties?pageSize=100", { headers: editHeaders })
  ).json();
  const editable = catalogRecords.items.find(
    (row) => row.internalName === catalogBody.internalName,
  );
  assert.ok(editable);
  const editApiPath = `/api/properties/${editable.id}`,
    editPath = `${catalogPath}/${editable.id}/edit`;
  const readEdit = (path = editApiPath, cookie = catalogManagerCookie) =>
    fetch(web + path, { headers: cookie ? { cookie } : {} });
  const putEdit = (body, cookie = catalogManagerCookie, origin = web, path = editApiPath) =>
    fetch(web + path, {
      method: "PUT",
      headers: { origin, "content-type": "application/json", ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(body),
    });
  assert.equal((await readEdit(editApiPath, "")).status, 401);
  assert.equal((await readEdit(editApiPath, viewerCookie)).status, 403);
  assert.equal((await readEdit("/api/properties/bad")).status, 400);
  assert.equal((await readEdit(`/api/properties/${randomUUID()}`)).status, 404);
  assert.equal((await readEdit(editApiPath + "?extra=1")).status, 400);
  const editResponse = await readEdit();
  assert.equal(editResponse.status, 200);
  assert.equal(editResponse.headers.get("cache-control"), "no-store");
  const editor = await editResponse.json();
  assert.deepEqual(
    Object.keys(editor).sort(),
    [
      "propertyCode",
      "internalName",
      "propertyType",
      "areaSqm",
      "bedrooms",
      "bathrooms",
      "floorLabel",
      "legacyReference",
      "project",
      "building",
      "directProjectId",
      "buildingId",
      "version",
      "createdByName",
      "createdAt",
      "updatedAt",
    ].sort(),
  );
  assert.equal(editor.version, 1);
  assert.equal(editor.bedrooms, 0);
  assert.equal(editor.bathrooms, null);
  assert.equal(editor.floorLabel, "12A");
  assert.equal(editor.internalName, catalogBody.internalName);
  const editorHtml = await (await readEdit(editPath)).text();
  assert.match(editorHtml, /แก้ไขทรัพย์ฉบับร่าง/);
  assert.match(editorHtml, /id="catalog-internalName"/);
  for (const field of ["bedrooms", "bathrooms", "floorLabel"])
    assert.ok(editorHtml.includes(`id="catalog-${field}"`));
  assert.match(editorHtml, /บันทึกการแก้ไข/);
  assert.ok(editorHtml.includes(editor.propertyCode));
  assert.ok(editorHtml.includes(editor.createdByName));
  assert.doesNotMatch(editorHtml, /<input[^>]*name="propertyCode"/);
  assert.doesNotMatch(editorHtml, /<input[^>]*name="createdById"/);
  const guestEditor = await fetch(web + editPath, { redirect: "manual" });
  if (guestEditor.status === 307) assert.match(guestEditor.headers.get("location"), /sign-in/);
  else {
    const html = await guestEditor.text();
    assert.match(html, /http-equiv="refresh"[^>]*sign-in/);
    assert.doesNotMatch(html, /id="catalog-internalName"/);
  }
  assert.match(await (await readEdit(editPath, viewerCookie)).text(), /ไม่มีสิทธิ์จัดการทะเบียนทรัพย์/);
  const updateSnapshot = {
    internalName: editor.internalName,
    propertyTypeId: editor.propertyType.id,
    areaSqm: editor.areaSqm,
    legacyReference: editor.legacyReference,
    directProjectId: editor.directProjectId,
    buildingId: editor.buildingId,
  };
  const updateBody = {
    expectedVersion: editor.version,
    snapshot: {
      ...updateSnapshot,
      internalName: "Demo Catalog BFF edited",
      areaSqm: "123456789012.123456",
    },
  };
  assert.equal(
    (await putEdit(updateBody, catalogManagerCookie, "https://cross-origin.invalid")).status,
    403,
  );
  assert.equal((await putEdit(updateBody, "")).status, 401);
  assert.equal((await putEdit(updateBody, viewerCookie)).status, 403);
  assert.equal((await putEdit({ ...updateBody, padding: "x".repeat(5000) })).status, 413);
  assert.equal((await putEdit({ ...updateBody, propertyCode: "PR-FORGED23" })).status, 400);
  assert.equal(
    (
      await putEdit({
        ...updateBody,
        snapshot: { ...updateBody.snapshot, createdById: randomUUID() },
      })
    ).status,
    400,
  );
  assert.equal(
    (await putEdit(updateBody, catalogManagerCookie, web, "/api/properties/bad")).status,
    400,
  );
  const savedEdit = await putEdit(updateBody);
  assert.equal(savedEdit.status, 200);
  assert.equal(savedEdit.headers.get("cache-control"), "no-store");
  assert.equal(await savedEdit.text(), "");
  const afterEdit = await (await readEdit()).json();
  assert.equal(afterEdit.version, 2);
  assert.equal(afterEdit.areaSqm, "123456789012.123456");
  assert.equal(afterEdit.propertyCode, editor.propertyCode);
  assert.equal(afterEdit.createdAt, editor.createdAt);
  assert.equal((await putEdit(updateBody)).status, 409);
  const noOp = await putEdit({ ...updateBody, expectedVersion: 2 });
  assert.equal(noOp.status, 200);
  assert.equal((await (await readEdit()).json()).version, 2);
  assert.match(await (await readEdit(catalogPath + "?updated=1")).text(), /บันทึกการแก้ไขทรัพย์แล้ว/);
  const pastEndEdit = await fetch(web + catalogPath + "?updated=1&page=1000&pageSize=10", {
    headers: { cookie: catalogManagerCookie },
    redirect: "manual",
  });
  if (pastEndEdit.status === 307)
    assert.ok(pastEndEdit.headers.get("location").includes("updated=1"));
  else assert.match(await pastEndEdit.text(), /http-equiv="refresh"[^>]*updated=1/);
  assert.equal(
    (await fetch(web + editPath.replace("/th/", "/en/"), { redirect: "manual" })).status,
    308,
  );
  const editFixtureDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  try {
    await editFixtureDb.propertyType.update({
      where: { id: catalogType.id },
      data: { archivedAt: new Date() },
    });
    const archivedTypeEditor = await (await readEdit(editPath)).text();
    assert.match(archivedTypeEditor, /รายการอ้างอิงเดิมที่เลิกใช้แล้ว/);
    assert.ok(archivedTypeEditor.includes(catalogType.nameTh));
    assert.match(archivedTypeEditor, /id="catalog-propertyTypeId"/);
    const retained = await putEdit({
      expectedVersion: 2,
      snapshot: { ...updateBody.snapshot, internalName: "Demo retained BFF type" },
    });
    assert.equal(retained.status, 200);
    const factsWrite = await fetch(api + `/api/v1/admin/properties/${editable.id}`, {
      method: "PUT",
      headers: { ...editHeaders, "content-type": "application/json" },
      body: JSON.stringify({
        expectedVersion: 3,
        snapshot: { ...updateBody.snapshot, bedrooms: 0, bathrooms: 2, floorLabel: " B1 " },
      }),
    });
    assert.equal(factsWrite.status, 200);
    assert.equal((await factsWrite.json()).floorLabel, "B1");
    const existingView = await (await readEdit()).json();
    assert.equal(existingView.bedrooms, 0);
    assert.equal(existingView.bathrooms, 2);
    assert.equal(existingView.floorLabel, "B1");
    const oldClientWrite = await putEdit({
      expectedVersion: 4,
      snapshot: {
        ...updateBody.snapshot,
        internalName: "Demo existing editor preserves room facts",
      },
    });
    assert.equal(oldClientWrite.status, 200);
    const storedFacts = await editFixtureDb.property.findUniqueOrThrow({
      where: { id: editable.id },
      select: { bedrooms: true, bathrooms: true, floorLabel: true, version: true },
    });
    assert.deepEqual(storedFacts, { bedrooms: 0, bathrooms: 2, floorLabel: "B1", version: 5 });
    const linkedEdit = catalogRecords.items.find(
      (row) => row.internalName === "Demo Context BFF Building in Project",
    );
    assert.ok(linkedEdit);
    const linkedPath = `${catalogPath}/${linkedEdit.id}/edit`;
    const linkedHtml = await (await readEdit(linkedPath)).text();
    assert.ok(linkedHtml.includes(buildingBody.nameTh));
    assert.ok(linkedHtml.includes(projectBody.nameTh));
    assert.match(linkedHtml, /id="catalog-buildingId"/);
    await editFixtureDb.property.update({
      where: { id: editable.id },
      data: { archivedAt: new Date() },
    });
    assert.equal((await readEdit()).status, 404);
    assert.equal((await putEdit({ ...updateBody, expectedVersion: 5 })).status, 409);
    assert.match(await (await readEdit(editPath)).text(), /ไม่พบทรัพย์นี้/);
  } finally {
    await editFixtureDb.$disconnect();
  }
  console.log("Back Office Property detail/edit BFF and SSR smoke passed");

  const attributeViewDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  try {
    await smokePropertyAttributes({
      api,
      web,
      adminCookie,
      managerCookie: catalogManagerCookie,
      viewerCookie,
      managerEmail: catalogManagerEmail,
      db: attributeViewDb,
    });
  } finally {
    await attributeViewDb.$disconnect();
  }

  const propertyArchiveTypeResponse = await fetch(api + "/api/v1/admin/property-types", {
    method: "POST",
    headers: {
      authorization: "Bearer " + adminCookie.slice(adminCookie.indexOf("=") + 1),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      key: "archive-smoke-" + randomUUID(),
      group: "RESIDENTIAL",
      nameTh: "Demo ประเภท archive",
      nameEn: "Demo Archive Type",
    }),
  });
  assert.equal(propertyArchiveTypeResponse.status, 201);
  const propertyArchiveType = await propertyArchiveTypeResponse.json();
  const archiveIntake = {
    ...catalogBody,
    propertyTypeId: propertyArchiveType.id,
    internalName: "Demo Archive BFF",
  };
  assert.equal((await postCatalog(archiveIntake)).status, 201);
  const archiveRecords = await (
    await fetch(api + "/api/v1/admin/properties?pageSize=100", { headers: editHeaders })
  ).json();
  const archiveRecord = archiveRecords.items.find(
    (row) => row.internalName === archiveIntake.internalName,
  );
  assert.ok(archiveRecord);
  const archiveBffPath = "/api/properties/" + archiveRecord.id + "/archive";
  const postArchive = (
    body,
    cookie = catalogManagerCookie,
    origin = web,
    path = archiveBffPath,
    media = "application/json",
  ) =>
    fetch(web + path, {
      method: "POST",
      headers: { origin, "content-type": media, ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(body),
    });
  const archiveListHtml = await (await readEdit(catalogPath)).text();
  assert.ok(archiveListHtml.includes("เก็บเข้าคลัง"));
  assert.equal(
    (
      await postArchive(
        { expectedVersion: 1 },
        catalogManagerCookie,
        "https://cross-origin.invalid",
      )
    ).status,
    403,
  );
  assert.equal((await postArchive({ expectedVersion: 1 }, "")).status, 401);
  assert.equal((await postArchive({ expectedVersion: 1 }, viewerCookie)).status, 403);
  assert.equal(
    (
      await postArchive(
        { expectedVersion: 1 },
        catalogManagerCookie,
        web,
        "/api/properties/bad/archive",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await postArchive(
        { expectedVersion: 1 },
        catalogManagerCookie,
        web,
        "/api/properties/" + randomUUID() + "/archive",
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await postArchive(
        { expectedVersion: 1 },
        catalogManagerCookie,
        web,
        archiveBffPath + "?extra=1",
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await postArchive(
        { expectedVersion: 1 },
        catalogManagerCookie,
        web,
        archiveBffPath,
        "text/plain",
      )
    ).status,
    415,
  );
  assert.equal((await postArchive({ expectedVersion: 1, padding: "x".repeat(5000) })).status, 413);
  for (const body of [
    {},
    { expectedVersion: 0 },
    { expectedVersion: "1" },
    { expectedVersion: 1, createdById: randomUUID() },
    { expectedVersion: 1, archivedAt: new Date().toISOString() },
  ])
    assert.equal((await postArchive(body)).status, 400);
  assert.equal((await postArchive({ expectedVersion: 2 })).status, 409);
  const updatedArchive = await fetch(api + "/api/v1/admin/properties/" + archiveRecord.id, {
    method: "PUT",
    headers: { ...editHeaders, "content-type": "application/json" },
    body: JSON.stringify({
      expectedVersion: 1,
      snapshot: {
        ...archiveIntake,
        internalName: "Demo Archive BFF updated",
        directProjectId: null,
        buildingId: null,
      },
    }),
  });
  assert.equal(updatedArchive.status, 200);
  assert.equal((await postArchive({ expectedVersion: 1 })).status, 409);
  const archiveSaved = await postArchive({ expectedVersion: 2 });
  assert.equal(archiveSaved.status, 204);
  assert.equal(archiveSaved.headers.get("cache-control"), "no-store");
  assert.equal(await archiveSaved.text(), "");
  const archiveFixtureDb = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });
  try {
    const stored = await archiveFixtureDb.property.findUniqueOrThrow({
      where: { id: archiveRecord.id },
    });
    assert.equal(stored.version, 3);
    assert.ok(stored.archivedAt);
    assert.equal(stored.bedrooms, 0);
    assert.equal(stored.floorLabel, "12A");
    assert.equal((await postArchive({ expectedVersion: 2 })).status, 204);
    assert.equal((await postArchive({ expectedVersion: 2 }, viewerCookie)).status, 403);
    assert.deepEqual(
      await archiveFixtureDb.property.findUniqueOrThrow({ where: { id: archiveRecord.id } }),
      stored,
    );
    assert.equal(
      await archiveFixtureDb.auditEvent.count({
        where: { targetId: archiveRecord.id, action: "property.archived" },
      }),
      1,
    );
    assert.equal((await readEdit("/api/properties/" + archiveRecord.id)).status, 404);
    assert.ok(!(await (await readEdit(catalogPath)).text()).includes("Demo Archive BFF updated"));
    const notice = await (await readEdit(catalogPath + "?archived=1")).text();
    assert.ok(notice.includes("เก็บทรัพย์เข้าคลังแล้ว"));
    const past = await fetch(web + catalogPath + "?archived=1&page=1000&pageSize=10", {
      headers: { cookie: catalogManagerCookie },
      redirect: "manual",
    });
    if (past.status === 307) assert.ok(past.headers.get("location").includes("archived=1"));
    else assert.match(await past.text(), /http-equiv="refresh"[^>]*archived=1/);
    const active = await archiveFixtureDb.property.findMany({
      where: { archivedAt: null },
      select: { id: true, updatedAt: true },
    });
    try {
      await archiveFixtureDb.property.updateMany({
        where: { id: { in: active.map((p) => p.id) } },
        data: { archivedAt: new Date() },
      });
      const empty = await (await readEdit(catalogPath + "?archived=1")).text();
      assert.ok(empty.includes("ยังไม่มีทรัพย์ในทะเบียน"));
      assert.ok(empty.includes("เก็บทรัพย์เข้าคลังแล้ว"));
    } finally {
      for (const p of active)
        await archiveFixtureDb.property.update({
          where: { id: p.id },
          data: { archivedAt: null, updatedAt: p.updatedAt },
        });
    }
  } finally {
    await archiveFixtureDb.$disconnect();
  }
  console.log("Back Office Property archive BFF/SSR smoke passed");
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
