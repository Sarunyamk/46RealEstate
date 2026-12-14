import { randomInt } from "node:crypto";
import { Injectable } from "@nestjs/common";
import type { PropertyCodeGeneratorPort } from "./interfaces/property-code-generator.interface.js";
import {
  PROPERTY_CODE_ALPHABET,
  PROPERTY_CODE_LENGTH,
  PROPERTY_CODE_PREFIX,
} from "./property-catalog.constants.js";

@Injectable()
export class PropertyCodeGenerator implements PropertyCodeGeneratorPort {
  next() {
    return (
      PROPERTY_CODE_PREFIX +
      Array.from(
        { length: PROPERTY_CODE_LENGTH },
        () => PROPERTY_CODE_ALPHABET[randomInt(PROPERTY_CODE_ALPHABET.length)]!,
      ).join("")
    );
  }
}
