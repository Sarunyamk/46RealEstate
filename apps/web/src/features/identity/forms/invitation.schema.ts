import { z } from "zod";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";

export function invitationFormSchema(labels: BackOfficeMessages["invitation"]) {
  return z
    .object({
      password: z.string().min(1, { error: labels.passwordRequired }),
      confirmation: z.string().min(1, { error: labels.confirmationRequired }),
    })
    .refine(({ password, confirmation }) => password === confirmation, {
      path: ["confirmation"],
      error: labels.mismatch,
    });
}
