import type { CreateBackOfficeAccountData, ListUsersResponse } from "@46/api-client";
import { z } from "zod";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountRoleSelection } from "./account-role-selection.schema";
import { workEmailSchema } from "./work-email.schema";

export function accountCreateSchema(
  roles: ListUsersResponse["creatableRoles"],
  labels: BackOfficeMessages["accounts"]["create"],
) {
  return z.object({
    displayName: z.string().trim().min(1, { error: labels.nameRequired }),
    email: workEmailSchema(labels.emailInvalid),
    role: accountRoleSelection(roles, labels.roleRequired),
  }) satisfies z.ZodType<CreateBackOfficeAccountData["body"]>;
}
