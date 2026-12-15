import { z } from "zod";
import { propertyVersionSchema } from "./property-edit.schema.js";
export const propertyArchiveSchema = z.strictObject({ expectedVersion: propertyVersionSchema });
export type PropertyArchive = z.output<typeof propertyArchiveSchema>;
