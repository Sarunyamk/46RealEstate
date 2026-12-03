import { spawnSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { runPnpm } from "./pnpm-process.mjs";

const bin = process.env.PG_BIN;
if (!bin) throw new Error("Set PG_BIN to the PostgreSQL bin directory, then run pnpm test:db");
function executable(name) {
  return join(bin, process.platform === "win32" ? name + ".exe" : name);
}
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(command + " exited with " + result.status);
}

const reservation = createServer();
await new Promise((resolve, reject) => {
  reservation.once("error", reject);
  reservation.listen(0, "127.0.0.1", resolve);
});
const port = String(reservation.address().port);
await new Promise((resolve) => reservation.close(resolve));
const scratch = mkdtempSync(join(tmpdir(), "46-postgres-"));
const data = join(scratch, "data");
let postgres;
try {
  const password = randomBytes(24).toString("hex");
  const passwordFile = join(scratch, "init-password");
  writeFileSync(passwordFile, password + "\n", { mode: 0o600, flag: "wx" });
  run(executable("initdb"), [
    "-D",
    data,
    "-U",
    "foundation",
    "--auth=scram-sha-256",
    "--encoding=UTF8",
    "--locale=C",
    "--pwfile=" + passwordFile,
  ]);
  rmSync(passwordFile);
  postgres = spawn(executable("postgres"), ["-D", data, "-h", "127.0.0.1", "-p", port], {
    stdio: "inherit",
  });
  let launchError;
  postgres.once("error", (error) => {
    launchError = error;
  });
  let ready = false;
  for (let retry = 0; retry < 60 && !ready; retry++) {
    if (launchError) throw launchError;
    if (postgres.exitCode !== null) throw new Error("Temporary PostgreSQL stopped");
    ready =
      spawnSync(executable("pg_isready"), ["-h", "127.0.0.1", "-p", port], { stdio: "ignore" })
        .status === 0;
    if (!ready) await setTimeout(250);
  }
  if (!ready) throw new Error("Temporary PostgreSQL did not become ready");
  const url = `postgresql://foundation:${password}@127.0.0.1:${port}`;
  run(
    executable("createdb"),
    ["-h", "127.0.0.1", "-p", port, "-U", "foundation", "realestate_test"],
    {
      env: { ...process.env, PGPASSWORD: password },
    },
  );
  const testUrl = url + "/realestate_test";
  const migrationEnv = { ...process.env, DATABASE_URL: testUrl };
  for (const args of [
    ["migrate", "deploy"],
    ["migrate", "deploy"],
    [
      "migrate",
      "diff",
      "--from-config-datasource",
      "--to-schema",
      "prisma/schema.prisma",
      "--exit-code",
    ],
  ]) {
    const migration = runPnpm(["--filter", "@46/api", "exec", "prisma", ...args], migrationEnv);
    if (migration.error) throw migration.error;
    if (migration.status !== 0) throw new Error("Database migration verification failed");
  }
  const test = runPnpm(["test"], { ...process.env, TEST_DATABASE_URL: testUrl });
  if (test.error) throw test.error;
  if (test.status !== 0) throw new Error("Database tests failed");
  if (process.env.TEST_BACK_OFFICE_SMOKE === "1") {
    const smoke = runPnpm(["test:smoke"], { ...process.env, TEST_DATABASE_URL: testUrl });
    if (smoke.error) throw smoke.error;
    if (smoke.status !== 0) throw new Error("Back Office smoke failed");
  }
} finally {
  if (postgres?.pid && postgres.exitCode === null) {
    run(executable("pg_ctl"), ["-D", data, "-w", "-m", "fast", "stop"]);
    await new Promise((resolve) => {
      if (postgres.exitCode !== null) resolve();
      else postgres.once("close", resolve);
    });
  }
  rmSync(scratch, { recursive: true, force: true, maxRetries: 3 });
}
