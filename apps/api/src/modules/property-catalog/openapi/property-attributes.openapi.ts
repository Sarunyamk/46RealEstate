import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse } from "@nestjs/swagger";
import { openApiOutput, problemDetailsContent } from "#api/platform/openapi/openapi-schema";
import { ApiCatalogPagination } from "./property-catalog.openapi.js";
import { propertyAttributesSchema } from "../schemas/property-attributes.schema.js";
import { ApiPropertyParameter } from "./property-edit.openapi.js";

export function ApiReadPropertyAttributes() {
  return applyDecorators(
    ApiPropertyParameter(),
    ApiCatalogPagination(),
    ApiOperation({
      description:
        "Private/no-store Catalog-authorized Property attribute read in one consistent snapshot. Paginates applicable latest non-deprecated empty fields and current saved values. Saved values retain exact-version labels/options/rules even after revision or deprecation. Retired values are excluded and never restored. newerVersion is supplied only when a newer active version applies to this Property Type; it is not adopted automatically. Missing/archived Property returns 404. Invalid stored current values fail closed with 503. No writes, history endpoint or publication permission is granted.",
    }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyAttributesSchema) }),
    ApiResponse({ status: 404, content: problemDetailsContent }),
  );
}
