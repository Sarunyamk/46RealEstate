import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse } from "@nestjs/swagger";
import {
  openApiInput,
  openApiOutput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import {
  projectInputSchema,
  projectRecordSchema,
  projectListSchema,
} from "../schemas/project.schema.js";
import { ApiCatalogPagination } from "./property-catalog.openapi.js";

export function ApiCreateProject() {
  return applyDecorators(
    ApiOperation({
      description:
        "Create Project context with required Thai/English names. Requires an active Superadmin/Admin/Manager and property.catalog.manage. Server supplies immutable PJ code, creator and timestamps; creation and project.created Audit Event are atomic. Code collision retries are bounded. Does not create Property, Building or Listing.",
    }),
    ApiBody({ schema: openApiInput(projectInputSchema) }),
    ApiResponse({ status: 201, schema: openApiOutput(projectRecordSchema) }),
    ApiResponse({ status: 415, content: problemDetailsContent }),
  );
}
export function ApiListProjects() {
  return applyDecorators(
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "List non-archived Project context ordered by createdAt/id descending. Rechecks active session and Catalog authorization under a consistent private/no-store snapshot. Creator name is a current display name; no contact or private location fields are returned.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(projectListSchema) }),
  );
}
