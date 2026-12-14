import { Injectable } from "@nestjs/common";
import type { PropertyCodeGeneratorPort } from "./interfaces/property-code-generator.interface.js";
import { PROPERTY_CODE_PREFIX } from "./property-catalog.constants.js";
import { randomCatalogCode } from "./random-catalog-code.js";

@Injectable()
export class PropertyCodeGenerator implements PropertyCodeGeneratorPort {
  next() {
    return randomCatalogCode(PROPERTY_CODE_PREFIX);
  }
}
