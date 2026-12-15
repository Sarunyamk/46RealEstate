import { z } from "zod";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";

const count = z.int().min(0).max(2147483647);
const floor = z.string().trim().max(32, labels.floorInvalid);
const countInput = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (/^\d+$/.test(value) && count.safeParse(Number(value)).success),
    labels.roomCountInvalid,
  );
export const propertyRoomFormSchema = z.object({
  bedrooms: countInput,
  bathrooms: countInput,
  floorLabel: floor,
});
export const propertyRoomViewSchema = z.object({
  bedrooms: count.nullable(),
  bathrooms: count.nullable(),
  floorLabel: floor.min(1).nullable(),
});
export type PropertyRoomView = z.output<typeof propertyRoomViewSchema>;
