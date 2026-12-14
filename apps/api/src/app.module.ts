import { Module } from "@nestjs/common";
import { PropertyCatalogModule } from "#api/modules/property-catalog/property-catalog.module";
import { PropertySchemaModule } from "#api/modules/property-schema/property-schema.module";
import { AuditModule } from "#api/modules/audit/audit.module";
import { AuthModule } from "#api/modules/auth/auth.module";
import { UserModule } from "#api/modules/user/user.module";
import { AppConfigModule } from "#api/platform/config/app-config.module";
import { PrismaModule } from "#api/platform/database/prisma.module";
import { HealthModule } from "#api/platform/health/health.module";

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    UserModule,
    AuditModule,
    PropertySchemaModule,
    PropertyCatalogModule,
  ],
})
export class AppModule {}
