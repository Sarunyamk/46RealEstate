import { Injectable } from "@nestjs/common";
import type { ProjectCodeGeneratorPort } from "./interfaces/project-code-generator.interface.js";
import { PROJECT_CODE_PREFIX } from "./property-catalog.constants.js";
import { randomCatalogCode } from "./random-catalog-code.js";

@Injectable()
export class ProjectCodeGenerator implements ProjectCodeGeneratorPort {
  next() {
    return randomCatalogCode(PROJECT_CODE_PREFIX);
  }
}
