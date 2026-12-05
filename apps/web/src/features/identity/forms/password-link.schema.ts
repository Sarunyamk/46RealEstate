import { z } from "zod";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";

export function passwordLinkFormSchema(
  labels: Pick<
    BackOfficeMessages["invitation"],
    "passwordRequired" | "confirmationRequired" | "mismatch"
  >,
) {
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
