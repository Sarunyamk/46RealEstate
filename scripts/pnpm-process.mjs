import { spawnSync } from "node:child_process";

export function runPnpm(args, env) {
  const executable = process.env.npm_execpath;
  if (!executable) throw new Error("Run this script through pnpm");
  const nodeScript = /\.[cm]?js$/i.test(executable);
  return spawnSync(
    nodeScript ? process.execPath : executable,
    nodeScript ? [executable, ...args] : args,
    {
      env,
      stdio: "inherit",
    },
  );
}
