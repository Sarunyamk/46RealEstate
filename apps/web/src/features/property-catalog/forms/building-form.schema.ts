import { z } from "zod";
import type { CreateBuildingData } from "@46/api-client";
import { buildingMessages as labels } from "@/i18n/messages/back-office/building.th";
const name = z.string().trim().min(1, labels.required).max(160, labels.tooLong);
export const buildingFormSchema = z.object({
  nameTh: name,
  nameEn: name,
  projectId: z.union([z.literal(""), z.uuid(labels.invalidProject)]),
});
export type BuildingFormValues = z.output<typeof buildingFormSchema>;
export function buildingCreateRequest(values: BuildingFormValues): CreateBuildingData["body"] {
  return { nameTh: values.nameTh, nameEn: values.nameEn, projectId: values.projectId || null };
}
