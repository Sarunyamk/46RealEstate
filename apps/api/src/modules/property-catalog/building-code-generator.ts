import { Injectable } from "@nestjs/common";
import type { BuildingCodeGeneratorPort } from "./interfaces/building-code-generator.interface.js";
import { BUILDING_CODE_PREFIX } from "./property-catalog.constants.js";
import { randomCatalogCode } from "./random-catalog-code.js";
@Injectable()
export class BuildingCodeGenerator implements BuildingCodeGeneratorPort {
  next() {
    return randomCatalogCode(BUILDING_CODE_PREFIX);
  }
}
