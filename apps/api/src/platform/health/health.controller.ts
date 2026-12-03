import {
  Controller,
  Get,
  Inject,
  SerializeOptions,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { Database } from "../database/database.module.js";
import { problemDetailsSchema } from "../errors/problem-details.filter.js";

const alive = z.object({ status: z.literal("ok") });
const ready = z.object({ status: z.literal("ready") });
const openApi = { target: "openapi-3.0" } as const;

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(@Inject(Database) private readonly database: Database) {}

  @Get("live")
  @SerializeOptions({ schema: alive })
  @ApiOkResponse({ schema: alive["~standard"].jsonSchema.output(openApi) })
  getLiveness(): z.infer<typeof alive> {
    return { status: "ok" };
  }

  @Get("ready")
  @SerializeOptions({ schema: ready })
  @ApiOkResponse({ schema: ready["~standard"].jsonSchema.output(openApi) })
  @ApiServiceUnavailableResponse({
    content: {
      "application/problem+json": {
        schema: problemDetailsSchema["~standard"].jsonSchema.output(openApi),
      },
    },
  })
  async getReadiness(): Promise<z.infer<typeof ready>> {
    if (!(await this.database.isReady())) throw new ServiceUnavailableException();
    return { status: "ready" };
  }
}
