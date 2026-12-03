import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const secretPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,}|AKIA[A-Z0-9]{16})\b/,
  /\bpostgres(?:ql)?:\/\/[^\s/:$<]+:[^\s/@$<{]+@[^\s/]+/i,
];
for (const path of files) {
  const envFile = /(?:^|\/)\.env(?:$|\.)/.test(path);
  if (envFile && !path.endsWith("/.env.example") && path !== ".env.example") {
    console.error("Tracked environment file: " + path);
    process.exitCode = 1;
    continue;
  }
  if (!/\.(m?[jt]sx?|json|md|ya?ml|toml|sql|prisma|example|html)$/.test(path)) continue;
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) continue;
  const source = readFileSync(path, "utf8").replaceAll("USER:PASSWORD@", "");
  if (secretPatterns.some((pattern) => pattern.test(source))) {
    console.error("Potential embedded secret: " + path);
    process.exitCode = 1;
  }
}
