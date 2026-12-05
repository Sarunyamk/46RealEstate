import type { CreatePropertyTypeData } from "@46/api-client";
import { z } from "zod";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";

type Group = CreatePropertyTypeData["body"]["group"];
export const propertyTypeGroups = Object.keys(labels.groups) as Group[];
export const propertyTypeFormSchema = z.object({
  key: z
    .string()
    .max(64, labels.tooLong)
    .regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/, labels.invalidKey),
  nameTh: z.string().trim().min(1, labels.required).max(160, labels.tooLong),
  nameEn: z.string().trim().min(1, labels.required).max(160, labels.tooLong),
  group: z.string().pipe(z.enum(propertyTypeGroups, { error: labels.groupRequired })),
}) satisfies z.ZodType<CreatePropertyTypeData["body"]>;
