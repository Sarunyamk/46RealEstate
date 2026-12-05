import {
  Controller,
  ForbiddenException,
  Get,
  Query,
  SerializeOptions,
  UseGuards,
} from "@nestjs/common";
import { CurrentSession } from "#api/modules/auth/decorators/session.decorator";
import { SessionGuard, type CurrentSessionData } from "#api/modules/auth/guards/session.guard";
import { CorrelationId } from "#api/platform/http/correlation-id.decorator";
import { AuditService } from "./audit.service.js";
import type { AuditPage } from "./interfaces/audit-repository.interface.js";
import { ApiListAuditEvents } from "./openapi/audit-event-list.openapi.js";
import {
  auditEventListQuerySchema,
  auditEventListResponseSchema,
} from "./schemas/audit-event-list.schema.js";

@Controller("api/v1/admin/audit-events")
@UseGuards(SessionGuard)
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @ApiListAuditEvents()
  @SerializeOptions({ schema: auditEventListResponseSchema })
  async listAuditEvents(
    @Query({ schema: auditEventListQuerySchema }) query: AuditPage,
    @CurrentSession() session: CurrentSessionData,
    @CorrelationId() correlationId: string,
  ) {
    const result = await this.audit.listAccountEvents(session.userId, query, correlationId);
    if (!result) throw new ForbiddenException();
    return result;
  }
}
