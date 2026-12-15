import { z } from "zod";
import { PROPERTY_CATALOG_MAX_PAGE } from "../property-catalog.constants.js";
import {
  propertyRoomFactsSchema,
  propertyRoomFactsInputSchema,
} from "./property-room-facts.schema.js";
import {
  buildingChoiceShape,
  buildingReferenceSchema,
  projectChoiceSchema,
  projectReferenceSchema,
} from "./catalog-context.schema.js";

const label = z.string().trim().min(1).max(160);
const area = z
  .string()
  .regex(/^(?:0|[1-9]\d{0,11})(?:\.\d{1,6})?$/)
  .refine(
    (value) => /[1-9]/.test(value) && value.trim() === value,
    "Area must be positive and exact",
  );
const optionalReference = z
  .uuid()
  .transform((id) => id.toLowerCase())
  .nullable()
  .optional();
export const propertyInputSchema = z
  .strictObject({
    ...propertyRoomFactsInputSchema.shape,
    internalName: label,
    propertyTypeId: z.uuid().transform((id) => id.toLowerCase()),
    legacyReference: label.nullable().optional(),
    areaSqm: area.nullable().optional(),
    directProjectId: optionalReference,
    buildingId: optionalReference,
  })
  .refine((input) => !(input.directProjectId && input.buildingId), {
    message: "Choose a direct Project or Building, not both",
    path: ["buildingId"],
  });
export type PropertyInput = z.output<typeof propertyInputSchema>;
export const catalogPageSchema = z.number().int().min(1).max(PROPERTY_CATALOG_MAX_PAGE).default(1);
export const catalogPageSizeSchema = z
  .union([z.literal(10), z.literal(25), z.literal(50), z.literal(100)])
  .default(25);
const queryNumber = z
  .string()
  .regex(/^[1-9]\d*$/)
  .pipe(z.coerce.number())
  .optional();
export const propertyQuerySchema = z.strictObject({
  page: queryNumber.pipe(catalogPageSchema),
  pageSize: queryNumber.pipe(catalogPageSizeSchema),
});
export const propertyTypeChoiceSchema = z.object({
  id: z.uuid(),
  nameTh: z.string(),
  nameEn: z.string(),
});
export const propertyRecordSchema = z.object({
  ...propertyRoomFactsSchema.shape,
  id: z.uuid(),
  propertyCode: z.string(),
  internalName: z.string(),
  propertyType: propertyTypeChoiceSchema.extend({ archived: z.boolean() }),
  legacyReference: z.string().nullable(),
  areaSqm: area.nullable(),
  project: projectReferenceSchema.nullable(),
  building: buildingReferenceSchema.nullable(),
  createdById: z.uuid(),
  createdByName: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const catalogPageEnvelopeSchema = z.object({
  page: catalogPageSchema,
  pageSize: catalogPageSizeSchema,
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative().max(PROPERTY_CATALOG_MAX_PAGE),
});
export const propertyListSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(propertyRecordSchema),
});
export const propertyTypeChoicesSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(propertyTypeChoiceSchema),
});
export const propertyProjectChoicesSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(projectChoiceSchema),
});
export const propertyBuildingChoicesSchema = catalogPageEnvelopeSchema.extend({
  items: z.array(z.object({ ...buildingChoiceShape, project: projectChoiceSchema.nullable() })),
});
