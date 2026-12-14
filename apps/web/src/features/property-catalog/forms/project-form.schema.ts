import { z } from "zod";
import type { CreateProjectData } from "@46/api-client";
import { projectMessages as labels } from "@/i18n/messages/back-office/project.th";
const name = z.string().trim().min(1, labels.required).max(160, labels.tooLong);
export const projectFormSchema = z.object({ nameTh: name, nameEn: name });
export type ProjectFormValues = z.output<typeof projectFormSchema>;
export function projectCreateRequest(values: ProjectFormValues): CreateProjectData["body"] {
  return values;
}
