import { Controller, Get, SerializeOptions } from "@nestjs/common";
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { openApiOutput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { livenessResponseSchema, readinessResponseSchema } from "./health.schema.js";
import { HealthService } from "./health.service.js";

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get("live")
  @SerializeOptions({ schema: livenessResponseSchema })
  @ApiOkResponse({ schema: openApiOutput(livenessResponseSchema) })
  getLiveness() {
    return this.health.getLiveness();
  }

  @Get("ready")
  @SerializeOptions({ schema: readinessResponseSchema })
  @ApiOkResponse({ schema: openApiOutput(readinessResponseSchema) })
  @ApiServiceUnavailableResponse({
    content: problemDetailsContent,
  })
  getReadiness() {
    return this.health.getReadiness();
  }
}
