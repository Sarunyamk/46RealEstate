import { z } from "zod";

export const attributeDefinitionDeprecationSchema = z.strictObject({
  expectedVersion: z.int().min(1).max(2147483647),
});
export type AttributeDefinitionDeprecation = z.output<typeof attributeDefinitionDeprecationSchema>;
