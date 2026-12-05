import type { LoginData } from "@46/api-client";
import { z } from "zod";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { workEmailSchema } from "./work-email.schema";

type ValidationMessages = Pick<
  BackOfficeMessages["backOffice"],
  "invalidEmail" | "passwordRequired"
>;

export function signInSchema({ invalidEmail, passwordRequired }: ValidationMessages) {
  return z.object({
    email: workEmailSchema(invalidEmail),
    password: z.string().min(1, { error: passwordRequired }),
  }) satisfies z.ZodType<LoginData["body"]>;
}
