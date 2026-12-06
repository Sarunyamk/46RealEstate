import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout } from "node:timers/promises";

const host = "127.0.0.1";
const apiPort = 56531;
const webPort = 56532;
const api = `http://${host}:${apiPort}`;
const web = `http://${host}:${webPort}`;
const children = [];
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

function start(args, directory, environment) {
  const child = spawn(process.execPath, args, {
    cwd: new URL(directory, import.meta.url),
    env: { ...process.env, ...environment },
    stdio: "inherit",
    windowsHide: true,
  });
  children.push(child);
  child.once("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.once("exit", (code) => {
    if (!stopping) stop(code || 1);
  });
}

async function checkPort(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", () =>
      reject(
        new Error(
          `Port ${port} is in use. Stop the existing preview before running pnpm preview again.`,
        ),
      ),
    );
    server.listen(port, host, () => server.close(resolve));
  });
}

async function ready(url) {
  for (let attempt = 0; attempt < 100 && !stopping; attempt++) {
    if ((await fetch(url, { signal: AbortSignal.timeout(1500) }).catch(() => null))?.ok) return;
    await setTimeout(250);
  }
  throw new Error(
    `Preview unavailable: ${url}. Check the build and apps/api/.env database settings.`,
  );
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

try {
  await checkPort(apiPort);
  await checkPort(webPort);
  start(["--env-file=.env", "dist/main.js"], "../apps/api/", {
    APP_ENV: "development",
    API_HOST: host,
    API_PORT: String(apiPort),
  });
  await ready(`${api}/health/ready`);
  start(
    ["node_modules/next/dist/bin/next", "start", "-p", String(webPort), "-H", host],
    "../apps/web/",
    {
      NEST_API_URL: api,
      WEB_ORIGIN: web,
    },
  );
  await ready(`${web}/th/back-office/sign-in`);
  console.log(`Preview ready: ${web}/th/back-office/property-types`);
} catch (error) {
  console.error(error.message);
  stop(1);
}
