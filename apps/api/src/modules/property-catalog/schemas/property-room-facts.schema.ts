import { z } from "zod";
import {
  PROPERTY_ROOM_COUNT_MAX,
  PROPERTY_FLOOR_LABEL_MAX_LENGTH,
} from "../property-catalog.constants.js";

const roomCount = z.int().min(0).max(PROPERTY_ROOM_COUNT_MAX).nullable();
export const propertyRoomFactsSchema = z.object({
  bedrooms: roomCount,
  bathrooms: roomCount,
  floorLabel: z.string().trim().min(1).max(PROPERTY_FLOOR_LABEL_MAX_LENGTH).nullable(),
});
export const propertyRoomFactsInputSchema = propertyRoomFactsSchema.partial();
export type PropertyRoomFacts = z.output<typeof propertyRoomFactsSchema>;
