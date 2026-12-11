import { Module } from "@nestjs/common";
import { AuthModule } from "#api/modules/auth/auth.module";
import { UserModule } from "#api/modules/user/user.module";
import { PROPERTY_SCHEMA_REPOSITORY } from "./interfaces/property-schema-repository.interface.js";
import { PropertySchemaController } from "./property-schema.controller.js";
import { AttributeDefinitionController } from "./attribute-definition.controller.js";
import { PropertySchemaRepository } from "./property-schema.repository.js";
import { PropertySchemaService } from "./property-schema.service.js";

@Module({
  imports: [AuthModule, UserModule],
  controllers: [PropertySchemaController, AttributeDefinitionController],
  providers: [
    PropertySchemaService,
    { provide: PROPERTY_SCHEMA_REPOSITORY, useClass: PropertySchemaRepository },
  ],
})
export class PropertySchemaModule {}
