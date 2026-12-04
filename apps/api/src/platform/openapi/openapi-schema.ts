import type { ZodType } from "zod";
import { problemDetailsSchema } from "#api/platform/errors/problem-details.schema";
import { OPENAPI_SCHEMA_OPTIONS } from "./openapi.constants.js";

export function openApiInput(schema: ZodType) {
  return schema["~standard"].jsonSchema.input(OPENAPI_SCHEMA_OPTIONS);
}

export function openApiOutput(schema: ZodType) {
  return schema["~standard"].jsonSchema.output(OPENAPI_SCHEMA_OPTIONS);
}

export const problemDetailsContent = {
  "application/problem+json": { schema: openApiOutput(problemDetailsSchema) },
};
