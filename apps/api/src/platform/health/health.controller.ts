import { Controller, Get, SerializeOptions } from "@nestjs/common";
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { problemDetailsSchema } from "../errors/problem-details.filter.js";
import { livenessResponseSchema, readinessResponseSchema } from "./health.schema.js";
import { HealthService } from "./health.service.js";

const openApi = { target: "openapi-3.0" } as const;

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get("live")
  @SerializeOptions({ schema: livenessResponseSchema })
  @ApiOkResponse({ schema: livenessResponseSchema["~standard"].jsonSchema.output(openApi) })
  getLiveness() {
    return this.health.getLiveness();
  }

  @Get("ready")
  @SerializeOptions({ schema: readinessResponseSchema })
  @ApiOkResponse({ schema: readinessResponseSchema["~standard"].jsonSchema.output(openApi) })
  @ApiServiceUnavailableResponse({
    content: {
      "application/problem+json": {
        schema: problemDetailsSchema["~standard"].jsonSchema.output(openApi),
      },
    },
  })
  getReadiness() {
    return this.health.getReadiness();
  }
}
