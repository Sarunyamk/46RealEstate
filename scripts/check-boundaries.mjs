import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const rawPalette =
  /(?:\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|decoration|shadow|accent|caret|placeholder)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d{2,3}\b|#[0-9a-f]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\s*\()/i;
const forbiddenServer =
  /(?:^|\/)(?:@prisma|@nestjs|pg|apps\/api|generated\/prisma)(?:\/|$)|^@46\/api(?:\/|$)/;
const forbiddenUi = /@46\/(?:api-client|web)|(?:^|\/)apps\//;
function violations(path, source) {
  const reasons = [];
  for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
    if (
      forbiddenServer.test(fileName) ||
      (path.startsWith("packages/ui/") && forbiddenUi.test(fileName))
    ) {
      reasons.push(`forbidden import ${fileName}`);
    }
  }
  if (path !== "packages/ui/src/styles/tokens.css" && rawPalette.test(source))
    reasons.push("use a semantic color token");
  return reasons;
}

assert.deepEqual(
  violations("apps/web/src/test.tsx", 'import { x } from "@prisma/client"; "bg-red-500";'),
  ["forbidden import @prisma/client", "use a semantic color token"],
);
assert.deepEqual(
  violations("apps/web/src/test.tsx", 'import { x } from "@46/api-client"; "bg-primary";'),
  [],
);
for (const root of ["apps/web/src", "packages/ui/src"]) {
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(tsx?|css)$/.test(entry.name)) continue;
    const path = join(entry.parentPath, entry.name).replaceAll("\\", "/");
    const issues = violations(path, readFileSync(path, "utf8"));
    if (issues.length) {
      process.exitCode = 1;
      console.error(`${path}: ${issues.join(", ")}`);
    }
  }
}
