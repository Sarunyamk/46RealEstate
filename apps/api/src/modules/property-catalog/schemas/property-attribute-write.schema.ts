import { z } from "zod";
import {
  ATTRIBUTE_MAX_TEXT_LENGTH,
  ATTRIBUTE_MAX_OPTIONS,
} from "#api/modules/property-schema/attribute-definition.constants";
import { PROPERTY_ATTRIBUTE_MAX_CHANGES } from "../property-catalog.constants.js";
import { propertyVersionSchema } from "./property-edit.schema.js";
const attributeId = z.uuid().transform((id) => id.toLowerCase());
const change = z.discriminatedUnion("operation", [
  z.strictObject({
    operation: z.enum(["set", "adopt"]),
    definitionId: attributeId,
    definitionVersionId: attributeId,
    value: z.union([
      z.string().max(ATTRIBUTE_MAX_TEXT_LENGTH),
      z.boolean(),
      z.array(z.string().max(64)).max(ATTRIBUTE_MAX_OPTIONS),
    ]),
  }),
  z.strictObject({ operation: z.literal("clear"), definitionId: attributeId }),
]);
export const propertyAttributeWriteSchema = z.strictObject({
  expectedPropertyVersion: propertyVersionSchema,
  changes: z
    .array(change)
    .min(1)
    .max(PROPERTY_ATTRIBUTE_MAX_CHANGES)
    .refine(
      (changes) => new Set(changes.map((item) => item.definitionId)).size === changes.length,
      { message: "Choose each Attribute Definition once" },
    ),
});
export const propertyAttributeWriteQuerySchema = z.strictObject({});
export const propertyAttributeWrittenSchema = z.object({
  propertyId: z.uuid(),
  propertyVersion: propertyVersionSchema,
  updatedAt: z.iso.datetime(),
  changed: z.boolean(),
});
export type PropertyAttributeWrite = z.output<typeof propertyAttributeWriteSchema>;
