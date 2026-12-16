import { applyDecorators } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiBody } from "@nestjs/swagger";
import {
  openApiOutput,
  openApiInput,
  problemDetailsContent,
} from "#api/platform/openapi/openapi-schema";
import { ApiCatalogPagination } from "./property-catalog.openapi.js";
import { propertyAttributesSchema } from "../schemas/property-attributes.schema.js";
import { ApiPropertyParameter } from "./property-edit.openapi.js";
import {
  propertyAttributeWriteSchema,
  propertyAttributeWrittenSchema,
} from "../schemas/property-attribute-write.schema.js";

export function ApiWritePropertyAttributes() {
  return applyDecorators(
    ApiPropertyParameter(),
    ApiOperation({
      description:
        "Atomic partial set/clear/adopt batch under live Catalog authorization and expectedPropertyVersion. Each definition occurs once; omitted fields are untouched. New/re-entered values require the latest applicable version; set on existing values must use their saved version, with no implicit adoption. Explicit adopt requires a current value, a different latest applicable target version and an explicit value valid under target rules; it retires the old record and is a real change even when the value is semantically equivalent. Missing current value, same/older/non-latest target and deprecated/inapplicable definitions conflict. Deprecated definitions allow clear only. Clear preserves history. Exact numeric equivalents and reordered identical multi-select keys are no-ops that preserve representation; stale Property versions still conflict. A real batch increments Property version once and commits immutable value replacements/retirement and one safe property.attributes.updated Audit together. Any invalid/conflicting change saves none. No-op returns changed:false with unchanged updatedAt/version/Audit; real change at Int32 exhaustion returns503. No automatic retry after uncertain responses: read current state before explicitly resubmitting. No automatic version migration, retired-value restoration, type-change acknowledgment, Unit or publication command. Query parameters are forbidden.",
    }),
    ApiBody({ schema: openApiInput(propertyAttributeWriteSchema) }),
    ApiResponse({ status: 200, schema: openApiOutput(propertyAttributeWrittenSchema) }),
    ...[404, 409, 413, 415].map((status) =>
      ApiResponse({ status, content: problemDetailsContent }),
    ),
  );
}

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
