import { applyDecorators } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiResponse, ApiParam } from "@nestjs/swagger";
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
import {
  projectIdSchema,
  projectUpdateSchema,
  projectDetailSchema,
} from "../schemas/project-edit.schema.js";

function projectParameter() {
  return ApiParam({ name: "projectId", schema: openApiInput(projectIdSchema) });
}
export function ApiReadProject() {
  return applyDecorators(
    projectParameter(),
    ApiOperation({
      description:
        "Read Project details under live Catalog authorization. Includes required bilingual names, immutable code/creator/timestamps, version and nullable archivedAt. Archived Projects remain readable but cannot be edited or newly assigned. No child mutation, contacts or private location data. Missing Project returns404; private/no-store.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(projectDetailSchema) }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
  );
}
export function ApiUpdateProject() {
  return applyDecorators(
    projectParameter(),
    ApiOperation({
      description:
        "Update required Thai/English Project names using expectedVersion and a strict snapshot. Allows referenced Projects without changing child relationships, versions, timestamps or lifecycle; dependent reads resolve current central names. Live actor/session/Catalog authorization precedes the Project row lock. Archived/stale Project returns409, missing returns404. Real changes atomically increment version/update timestamp and append one project.updated Audit with changed field names, not label payloads. Identical current-version names return unchanged detail with no version/timestamp/Audit write. Int32 exhaustion returns503 only for a real change. Identity/code/creator/createdAt are immutable and unknown fields are rejected. Does not archive or restore. After uncertain response read current state before retry.",
    }),
    ApiBody({ schema: openApiInput(projectUpdateSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(projectDetailSchema) }),
    ...[404, 409, 415].map((status) => ApiResponse({ status, content: problemDetailsContent })),
  );
}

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
