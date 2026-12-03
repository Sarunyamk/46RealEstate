import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runPnpm } from "./pnpm-process.mjs";

function listFiles(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(directory.length + 1))
    .sort();
}

function normalized(file) {
  return readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

const scratch = mkdtempSync(join(tmpdir(), "46-contract-"));
try {
  const spec = join(scratch, "openapi.json");
  const client = join(scratch, "client");
  const result = runPnpm(["contract:generate"], {
    ...process.env,
    OPENAPI_OUTPUT: spec,
    OPENAPI_INPUT: spec,
    OPENAPI_CLIENT_OUTPUT: client,
  });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, "Contract generation failed");
  assert.equal(
    normalized(spec),
    normalized("apps/api/openapi.json"),
    "OpenAPI changed. Run pnpm contract:generate.",
  );
  const checkedIn = join("packages", "api-client", "src", "generated");
  assert.deepEqual(listFiles(client), listFiles(checkedIn), "Generated client file set changed");
  for (const file of listFiles(client)) {
    assert.equal(
      normalized(join(client, file)),
      normalized(join(checkedIn, file)),
      `Stale generated client file: ${file}`,
    );
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
