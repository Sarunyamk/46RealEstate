import { randomInt } from "node:crypto";
import { CATALOG_CODE_ALPHABET, CATALOG_CODE_LENGTH } from "./property-catalog.constants.js";

// Shared approved PR/PJ/BL alphabet; uniqueness and bounded collision retry belong to persistence/application.
export function randomCatalogCode(prefix: "PR-" | "PJ-" | "BL-") {
  return (
    prefix +
    Array.from(
      { length: CATALOG_CODE_LENGTH },
      () => CATALOG_CODE_ALPHABET[randomInt(CATALOG_CODE_ALPHABET.length)]!,
    ).join("")
  );
}
