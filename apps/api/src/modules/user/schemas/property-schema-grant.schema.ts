import { z } from "zod";
import { PROPERTY_SCHEMA_MANAGE_CAPABILITY } from "#api/modules/property-schema/property-schema.constants";
import { PROPERTY_SCHEMA_GRANT_MODES, USER_GRANT_OVERRIDES } from "../user.constants.js";
import { userListStatusSchema } from "./user-list.schema.js";

export const propertySchemaGrantRequestSchema = z.strictObject({
  mode: z.enum(PROPERTY_SCHEMA_GRANT_MODES),
  expectedOverride: z.enum(USER_GRANT_OVERRIDES),
});
export type PropertySchemaGrantRequest = z.output<typeof propertySchemaGrantRequestSchema>;
export const propertySchemaGrantResponseSchema = z.object({
  userId: z.uuid(),
  displayName: z.string(),
  email: z.email(),
  status: userListStatusSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  capabilityKey: z.literal(PROPERTY_SCHEMA_MANAGE_CAPABILITY),
  roleDefault: z.boolean(),
  override: z.enum(USER_GRANT_OVERRIDES),
  effective: z.boolean(),
  grantCreatedAt: z.iso.datetime().nullable(),
  grantUpdatedAt: z.iso.datetime().nullable(),
});
