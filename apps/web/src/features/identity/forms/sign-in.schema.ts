import type { LoginData } from "@46/api-client";
import { z } from "zod";
import type { MessageCatalog } from "@/i18n/message-catalog";

type ValidationMessages = Pick<MessageCatalog["backOffice"], "invalidEmail" | "passwordRequired">;

export function signInSchema({ invalidEmail, passwordRequired }: ValidationMessages) {
  return z.object({
    email: z
      .string()
      .trim()
      .pipe(z.email({ error: invalidEmail })),
    password: z.string().min(1, { error: passwordRequired }),
  }) satisfies z.ZodType<LoginData["body"]>;
}
