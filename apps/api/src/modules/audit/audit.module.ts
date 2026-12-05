import { Module } from "@nestjs/common";
import { AuthModule } from "#api/modules/auth/auth.module";
import { UserModule } from "#api/modules/user/user.module";
import { AuditController } from "./audit.controller.js";
import { AuditRepository } from "./audit.repository.js";
import { AuditService } from "./audit.service.js";
import { AUDIT_REPOSITORY } from "./interfaces/audit-repository.interface.js";

@Module({
  imports: [AuthModule, UserModule],
  controllers: [AuditController],
  providers: [AuditService, { provide: AUDIT_REPOSITORY, useClass: AuditRepository }],
})
export class AuditModule {}
