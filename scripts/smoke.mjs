import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout } from "node:timers/promises";

const api = "http://127.0.0.1:4400";
const web = "http://127.0.0.1:3300";
const children = [];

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

try {
  start("../apps/api/", ["dist/main.js"], {
    API_HOST: "127.0.0.1",
    API_PORT: "4400",
    APP_ENV: "test",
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
} finally {
  for (const child of children.reverse()) if (child.exitCode === null) child.kill();
}
