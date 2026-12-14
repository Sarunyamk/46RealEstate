import { Module } from "@nestjs/common";
import { AuthModule } from "#api/modules/auth/auth.module";
import { UserModule } from "#api/modules/user/user.module";
import { PROPERTY_CATALOG_REPOSITORY } from "./interfaces/property-catalog-repository.interface.js";
import { PROPERTY_CODE_GENERATOR } from "./interfaces/property-code-generator.interface.js";
import { PropertyCatalogController } from "./property-catalog.controller.js";
import { PropertyCatalogService } from "./property-catalog.service.js";
import { PropertyCatalogRepository } from "./property-catalog.repository.js";
import { PropertyCodeGenerator } from "./property-code-generator.js";

@Module({
  imports: [AuthModule, UserModule],
  controllers: [PropertyCatalogController],
  providers: [
    PropertyCatalogService,
    { provide: PROPERTY_CATALOG_REPOSITORY, useClass: PropertyCatalogRepository },
    { provide: PROPERTY_CODE_GENERATOR, useClass: PropertyCodeGenerator },
  ],
})
export class PropertyCatalogModule {}
